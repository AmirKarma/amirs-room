import { EmptyState, SpatialExitSurface, StepBackButton } from '../../components/ui/RoomControls';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { NB_READING_UV } from '../../lib/notebook3d';
import { affineScreenTransform, isGeckoEngine, screenTransform } from '../../lib/tvApproach';
import { isPortraitNotebook, type NotebookPageGrip, type NotebookSpreadProjection, type NotebookTurnFrame, type NotebookTurnInk, type NotebookVisit } from '../../lib/notebookApproach';
import {
  formatEntryDateLabel,
  resolveEntryForLang,
  type JournalEntry,
  type JournalLang,
} from './types';
import { readNotebookBookmark, writeNotebookBookmark } from './notebookBookmark';
import { paintTurningInk } from './notebookInk';
import './notebookReader.css';

export interface NotebookReaderProps {
  entries: JournalEntry[];
  visit: NotebookVisit;
  reducedMotion: boolean;
  initialEntryId: string | null;
  initialFilter: JournalLang;
  projectNotebookRef: React.RefObject<(() => NotebookSpreadProjection | null) | null>;
  onPageTurnFrame: NotebookTurnFrame;
  onPersistSelection: (entryId: string, lang: JournalLang) => void;
  onSetDown: () => void;
}

const NOTEBOOK_LANGUAGES: { id: JournalLang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'de', label: 'Deutsch' },
  { id: 'fa', label: 'فارسی' },
];

const BOOKMARK_COPY = {
  en: { save: 'Save this entry', back: 'Go to saved entry', manage: 'Manage bookmark', replace: 'Bookmark this entry instead', remove: 'Remove bookmark', saved: 'Bookmark saved', temporary: 'Bookmark saved for this visit', removed: 'Bookmark removed', missing: 'The saved entry is unavailable' },
  de: { save: 'Eintrag merken', back: 'Zum gemerkten Eintrag', manage: 'Lesezeichen verwalten', replace: 'Diesen Eintrag stattdessen merken', remove: 'Lesezeichen entfernen', saved: 'Lesezeichen gespeichert', temporary: 'Für diesen Besuch gemerkt', removed: 'Lesezeichen entfernt', missing: 'Der gemerkte Eintrag ist nicht verfügbar' },
  fa: { save: 'ذخیرهٔ این نوشته', back: 'رفتن به نوشتهٔ ذخیره‌شده', manage: 'مدیریت نشانک', replace: 'جایگزینی با این نوشته', remove: 'حذف نشانک', saved: 'نشانک ذخیره شد', temporary: 'برای این بازدید ذخیره شد', removed: 'نشانک حذف شد', missing: 'نوشتهٔ ذخیره‌شده در دسترس نیست' },
};

const UI_COPY: Record<
  JournalLang,
  {
    heading: string;
    intro: string;
    entriesWord: (n: number) => string;
    contents: string;
    backToPage: string;
    language: string;
    older: string;
    newer: string;
    pageOf: (cur: number, total: number) => string;
    setDown: string;
    desktopNavHint: string;
    mobileNavHint: string;
    penLabel: string;
  }
> = {
  en: {
    heading: 'Pages & Fragments',
    intro: 'Poems, memories, thoughts, and stories from My Little World—read in English, German, or original Persian.',
    entriesWord: (n) => `${n} ${n === 1 ? 'entry' : 'entries'}`,
    contents: 'Contents',
    backToPage: 'Back to page',
    language: 'Notebook language',
    older: 'Prev',
    newer: 'Next',
    pageOf: (cur, total) => `Page ${cur} / ${total}`,
    setDown: 'Set down',
    desktopNavHint: '← / → keys to turn',
    mobileNavHint: 'Swipe left or right to turn',
    penLabel: 'Fountain pen',
  },
  de: {
    heading: 'Seiten & Fragmente',
    intro: 'Gedichte, Erinnerungen, Gedanken und Geschichten aus meiner kleinen Welt — auf Deutsch, Englisch oder Persisch.',
    entriesWord: (n) => `${n} ${n === 1 ? 'Eintrag' : 'Einträge'}`,
    contents: 'Inhalt',
    backToPage: 'Zur Seite',
    language: 'Sprache des Notizbuchs',
    older: 'Zurück',
    newer: 'Weiter',
    pageOf: (cur, total) => `Seite ${cur} / ${total}`,
    setDown: 'Weglegen',
    desktopNavHint: '← / → zum Blättern',
    mobileNavHint: 'Wischen zum Blättern',
    penLabel: 'Füllfederhalter',
  },
  fa: {
    heading: 'جهان کوچک من',
    intro: 'گزیده‌ای از شعرها، خاطرات، اندیشه‌ها و داستان‌ها — به فارسی اصلی، انگلیسی و آلمانی.',
    entriesWord: (n) => `${n} نوشته`,
    contents: 'فهرست',
    backToPage: 'بازگشت به متن',
    language: 'زبان دفتر',
    older: 'قبلی',
    newer: 'بعدی',
    pageOf: (cur, total) => `صفحه ${cur} از ${total}`,
    setDown: 'بستن دفتر',
    desktopNavHint: '← / → برای ورق زدن',
    mobileNavHint: 'برای ورق زدن بکشید',
    penLabel: 'خودنویس',
  },
};

interface PageDrag {
  id: number;
  x: number;
  y: number;
  lastX: number;
  time: number;
  velocity: number;
  progress: number;
  row: number;
  vertical: number;
  pageWidth: number;
  pageHeight: number;
  destination?: number;
  gripDirection?: 1 | -1;
  corner: boolean;
  direction?: 1 | -1;
}

export const NotebookReader: React.FC<NotebookReaderProps> = ({
  entries,
  visit,
  reducedMotion,
  initialEntryId,
  initialFilter,
  projectNotebookRef,
  onPageTurnFrame,
  onPersistSelection,
  onSetDown,
}) => {
  const [activeLang, setActiveLang] = useState<JournalLang>(initialFilter || 'en');
  const [isTouchViewport, setIsTouchViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  const [portrait, setPortrait] = useState(() => isPortraitNotebook(window.innerWidth, window.innerHeight));
  const [contentsOpen, setContentsOpen] = useState(false);
  const contentsButton = useRef<HTMLButtonElement>(null);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [bookmark, setBookmark] = useState(readNotebookBookmark);
  const [bookmarkMenu, setBookmarkMenu] = useState(false);
  const [bookmarkNotice, setBookmarkNotice] = useState('');
  const bookmarkControl = useRef<HTMLDivElement>(null);
  const ribbonButton = useRef<HTMLButtonElement>(null);
  const penControl = useRef<HTMLButtonElement>(null);
  const bookmarkButton = useRef<HTMLButtonElement>(null);
  const bookmarkCopy = BOOKMARK_COPY[activeLang];
  const languageControl = useRef<HTMLDivElement>(null);
  const languageButton = useRef<HTMLButtonElement>(null);

  const visibleEntries = useMemo(() => entries, [entries]);

  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    if (initialEntryId) {
      const found = entries.findIndex((e) => e.id === initialEntryId);
      if (found >= 0) return found;
    }
    return 0;
  });

  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, visibleEntries.length - 1));
  const activeEntry: JournalEntry | undefined = visibleEntries[safeIndex];
  const ui = UI_COPY[activeLang];
  const savedIndex = bookmark ? visibleEntries.findIndex(entry => entry.id === bookmark) : -1;
  const saveBookmark = (id: string | null) => {
    const stored = writeNotebookBookmark(id);
    setBookmark(id);
    setBookmarkMenu(false);
    setBookmarkNotice(id ? stored ? bookmarkCopy.saved : bookmarkCopy.temporary : bookmarkCopy.removed);
  };
  const languageLabel = NOTEBOOK_LANGUAGES.find(language => language.id === activeLang)?.label ?? activeLang;

  // Refs for smooth multi-page accelerated flip queue
  const committedEntryRef = useRef(safeIndex);
  const currentIndexRef = useRef(safeIndex);
  currentIndexRef.current = safeIndex;
  const visibleLenRef = useRef(visibleEntries.length);
  visibleLenRef.current = visibleEntries.length;

  const targetIndexRef = useRef<number | null>(null);
  const turnRafRef = useRef<number>(0);
  const turningRef = useRef(false);
  const jumpStrideRef = useRef(1);
  const drag = useRef<PageDrag | null>(null);
  const suppressCornerClick = useRef(false);
  const inkCopies = useRef<HTMLDivElement>(null);
  const [inkEntries, setInkEntries] = useState<[number, number] | null>(null);
  const inkCanvases = useRef<NotebookTurnInk | null>(null);

  const readingScrollRef = useRef<HTMLDivElement | null>(null);
  const tocScrollRef = useRef<HTMLDivElement | null>(null);
  const spreadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onResize = () => {
      setIsTouchViewport(window.innerWidth <= 768);
      const next = isPortraitNotebook(window.innerWidth, window.innerHeight);
      setPortrait(next);
      if (!next) {
        setContentsOpen(false);
        setLanguageOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (activeEntry) {
      onPersistSelection(activeEntry.id, activeLang);
    }
  }, [activeEntry, activeLang, onPersistSelection]);

  useEffect(() => {
    const scroller = tocScrollRef.current;
    if (!scroller || visit !== 'open' || (portrait && !contentsOpen)) return;
    const rows = [...scroller.querySelectorAll('.nb-toc-item')];
    const observer = new IntersectionObserver(records => {
      for (const { target, isIntersecting, intersectionRatio } of records) {
        target.toggleAttribute('data-cut-line', isIntersecting && intersectionRatio < .985);
      }
    }, { root: scroller, threshold: [0, .985] });
    rows.forEach(row => observer.observe(row));
    return () => {
      observer.disconnect();
      rows.forEach(row => row.removeAttribute('data-cut-line'));
    };
  }, [visit, portrait, contentsOpen, activeLang, visibleEntries]);

  useLayoutEffect(() => {
    committedEntryRef.current = safeIndex;
    if (readingScrollRef.current) readingScrollRef.current.scrollTop = 0;
  }, [safeIndex, activeEntry?.id]);

  const cancelTurnAnimation = useCallback(() => {
    if (turnRafRef.current) {
      cancelAnimationFrame(turnRafRef.current);
      turnRafRef.current = 0;
    }
    turningRef.current = false;
    targetIndexRef.current = null;
    jumpStrideRef.current = 1;
    drag.current = null;
    spreadRef.current?.removeAttribute('data-turning');
    onPageTurnFrame(0, 1);
  }, [onPageTurnFrame]);

  useEffect(() => {
    if (visit === 'close' || visit === 'return' || visit === 'idle') {
      cancelTurnAnimation();
    }
  }, [visit, cancelTurnAnimation]);

  useEffect(() => () => cancelTurnAnimation(), [cancelTurnAnimation]);

  const prepareTurn = useCallback((from: number, to: number, direction: 1 | -1) => {
    const spread = spreadRef.current;
    if (!spread) return undefined;
    const makeCanvas = () => Object.assign(document.createElement('canvas'), { width: 1024, height: 1365 });
    const ink = inkCanvases.current ??= { front: makeCanvas(), reverse: makeCanvas(), underneath: makeCanvas() };
    flushSync(() => setInkEntries([from, to]));
    const stage = inkCopies.current;
    const contents = spread.querySelector<HTMLElement>('.nb-slot-left > .nb-page');
    const [oldPage, newPage, contentsStage] = stage?.children ?? [];
    if (!stage || !contents || !oldPage || !newPage || !contentsStage) return undefined;
    const isPortraitPage = spread.classList.contains('is-portrait-page');
    stage.style.width = `${spread.offsetWidth / (isPortraitPage ? 1 : 2)}px`;
    const copy = contents.cloneNode(true) as HTMLElement;
    // Update active TOC row on the stationary left page to match the destination entry
    const tocButtons = copy.querySelectorAll<HTMLButtonElement>('.nb-toc-btn');
    tocButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === to);
    });
    contentsStage.replaceChildren(copy);
    // Preserve exact TOC scroll offset so the left page never jumps to top during turns
    const copyScroll = copy.querySelector('.nb-scroll');
    if (copyScroll) copyScroll.scrollTop = tocScrollRef.current?.scrollTop ?? 0;
    const oldScroll = oldPage.querySelector('.nb-reading-body');
    if (oldScroll) oldScroll.scrollTop = readingScrollRef.current?.scrollTop ?? 0;
    const readingUv = isPortraitPage ? NB_READING_UV : undefined;
    const valid = paintTurningInk(spread, (direction === 1 ? oldPage : newPage) as HTMLElement, ink.front, readingUv)
      && paintTurningInk(spread, copy, ink.reverse)
      && paintTurningInk(spread, (direction === 1 ? newPage : oldPage) as HTMLElement, ink.underneath, readingUv);
    return valid ? ink : undefined;
  }, []);

  const renderTurnFrame = useCallback<NotebookTurnFrame>((progress, direction, ink, grip) => {
    const moving = progress > 0 && progress < 1;
    const clamped = moving ? Math.max(.003, Math.min(.997, progress)) : progress;
    if (moving && ink) {
      // Hide DOM in the exact frame WebGL draws the printed texture — zero 1-frame blank flash!
      onPageTurnFrame(clamped, direction, ink, grip, () => {
        if (turningRef.current) spreadRef.current?.setAttribute('data-turning', '');
      });
      return;
    }
    if (moving) spreadRef.current?.setAttribute('data-turning', '');
    else spreadRef.current?.removeAttribute('data-turning');
    onPageTurnFrame(clamped, direction, ink, grip);
  }, [onPageTurnFrame]);

  const finishPrintedTurn = useCallback((index: number | undefined, direction: 1 | -1, done: () => void) => {
    if (index !== undefined && committedEntryRef.current !== index) {
      flushSync(() => setCurrentIndex(index));
    }
    // Remove the printed texture and reveal HTML in the exact same WebGL draw frame — zero double-vision ghost!
    onPageTurnFrame(0, direction, undefined, undefined, () => {
      spreadRef.current?.removeAttribute('data-turning');
      done();
    });
  }, [onPageTurnFrame]);

  const runNextStep = useCallback(() => {
    const goal = targetIndexRef.current;
    const len = visibleLenRef.current;
    const cur = currentIndexRef.current;
    if (goal === null || !len || goal === cur) {
      targetIndexRef.current = null;
      turningRef.current = false;
      renderTurnFrame(0, 1);
      return;
    }
    const direction: 1 | -1 = goal > cur ? 1 : -1;
    const remaining = Math.abs(goal - cur);
    const step = Math.min(remaining, jumpStrideRef.current);
    const next = cur + direction * step;
    if (reducedMotion) {
      currentIndexRef.current = goal;
      setCurrentIndex(goal);
      targetIndexRef.current = null;
      turningRef.current = false;
      renderTurnFrame(0, direction);
      return;
    }
    let ink = prepareTurn(cur, next, direction);
    if (!ink) {
      currentIndexRef.current = goal;
      setCurrentIndex(goal);
      targetIndexRef.current = null;
      turningRef.current = false;
      renderTurnFrame(0, direction);
      return;
    }
    const duration = remaining > 9 ? 245 : remaining > 2 ? 320 : 600;
    const started = performance.now();
    let queuedEntry = false;
    turningRef.current = true;
    const tick = (now: number) => {
      const raw = Math.min(1, (now - started) / duration);
      // Soft cushioned paper-settle curve: responsive lift-off, feather-gentle landing
      const p = raw < 1 ? 1 - Math.pow(1 - raw, 1.55) : 1;
      if (raw >= .74 && raw < 1 && !queuedEntry) {
        queuedEntry = true;
        setCurrentIndex(next);
      }
      if (raw < 1) {
        renderTurnFrame(p, direction, ink);
        ink = undefined;
        turnRafRef.current = requestAnimationFrame(tick);
        return;
      }
      turnRafRef.current = 0;
      finishPrintedTurn(next, direction, () => {
        if (targetIndexRef.current !== next) turnRafRef.current = requestAnimationFrame(runNextStep);
        else {
          targetIndexRef.current = null;
          turningRef.current = false;
        }
      });
    };
    turnRafRef.current = requestAnimationFrame(tick);
  }, [renderTurnFrame, finishPrintedTurn, prepareTurn, reducedMotion]);

  const navigateToIndex = useCallback(
    (targetIdx: number, jumpToEntry = false) => {
      const len = visibleLenRef.current;
      if (len === 0) return;
      const clamped = Math.min(Math.max(0, targetIdx), len - 1);
      if (clamped === currentIndexRef.current && !turningRef.current) return;

      targetIndexRef.current = clamped;
      jumpStrideRef.current = jumpToEntry ? Math.max(1, Math.ceil(Math.abs(clamped - currentIndexRef.current) / 4)) : 1;
      if (!turningRef.current) {
        runNextStep();
      }
    },
    [runNextStep]
  );

  const stepBy = useCallback(
    (delta: 1 | -1) => {
      const base = targetIndexRef.current ?? currentIndexRef.current;
      navigateToIndex(base + delta);
    },
    [navigateToIndex]
  );

  const handleSelectLanguage = (nextLang: JournalLang) => {
    if (nextLang === activeLang) return;
    cancelTurnAnimation();
    setActiveLang(nextLang);
    if (readingScrollRef.current) {
      readingScrollRef.current.scrollTop = 0;
    }
  };

  useEffect(() => {
    if (!languageOpen) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !languageControl.current?.contains(event.target)) setLanguageOpen(false);
    };
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [languageOpen]);

  useEffect(() => {
    if (visit !== 'open') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && !contentsOpen && !languageOpen && !bookmarkMenu) {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === 'ArrowRight' && !contentsOpen && !languageOpen && !bookmarkMenu) {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'Escape' && !e.repeat) {
        e.preventDefault();
        if (bookmarkMenu) {
          setBookmarkMenu(false);
          bookmarkButton.current?.focus();
        } else if (languageOpen) {
          setLanguageOpen(false);
          languageButton.current?.focus();
        } else if (portrait && contentsOpen) {
          setContentsOpen(false);
          contentsButton.current?.focus();
        } else onSetDown();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [visit, stepBy, onSetDown, contentsOpen, languageOpen, portrait, bookmarkMenu]);

  useLayoutEffect(() => {
    const el = spreadRef.current;
    if (!el || visit !== 'open') return;

    let raf = 0;
    const canvas = document.querySelector('.room-3d-canvas canvas');
    let contextAvailable = true;
    const align = () => {
      if (!contextAvailable) return;
      const vw = window.innerWidth;
      const proj = projectNotebookRef.current?.();
      if (!proj || proj.widthPx <= 100 || proj.heightPx <= (portrait ? 120 : 70)) {
        el.removeAttribute('data-paper-aligned');
        if (bookmarkControl.current) bookmarkControl.current.hidden = true;
        if (penControl.current) penControl.current.hidden = true;
        raf = requestAnimationFrame(align);
        return;
      }
      const layoutW = portrait ? Math.round(proj.widthPx) : vw <= 768 ? 640 : Math.max(760, Math.min(980, Math.round(proj.widthPx)));
      const layoutH = Math.round(layoutW * proj.heightPx / proj.widthPx);
      const useAffine = isGeckoEngine();
      el.style.width = `${layoutW}px`;
      el.style.height = `${layoutH}px`;
      el.style.transform = (useAffine ? affineScreenTransform : screenTransform)(proj.quad, new DOMRect(0, 0, layoutW, layoutH));
      el.setAttribute('data-paper-aligned', '');
      if (bookmarkControl.current) {
        bookmarkControl.current.style.left = `${Math.max(23, Math.min(vw - 23, proj.ribbon.x))}px`;
        bookmarkControl.current.style.top = `${Math.max(23, Math.min(window.innerHeight - 23, proj.ribbon.y))}px`;
        bookmarkControl.current.hidden = false;
      }
      if (penControl.current) {
        if (proj.pen.visible) {
          penControl.current.style.left = `${proj.pen.x}px`;
          penControl.current.style.top = `${proj.pen.y}px`;
          penControl.current.style.width = `${Math.max(48, Math.round(proj.pen.lengthPx + 26))}px`;
          penControl.current.style.transform = `translate(-50%, -50%) rotate(${proj.pen.angleDeg.toFixed(2)}deg)`;
          penControl.current.hidden = false;
        } else {
          penControl.current.hidden = true;
        }
      }
    };

    const onResize = () => {
      if (turningRef.current) cancelTurnAnimation();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(align);
    };
    const onContextLost = () => {
      contextAvailable = false;
      cancelAnimationFrame(raf);
      cancelTurnAnimation();
      el.removeAttribute('data-paper-aligned');
      if (bookmarkControl.current) bookmarkControl.current.hidden = true;
      if (penControl.current) penControl.current.hidden = true;
    };
    const onContextRestored = () => {
      contextAvailable = true;
      onResize();
    };
    align();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    canvas?.addEventListener('webglcontextlost', onContextLost);
    canvas?.addEventListener('webglcontextrestored', onContextRestored);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      canvas?.removeEventListener('webglcontextlost', onContextLost);
      canvas?.removeEventListener('webglcontextrestored', onContextRestored);
    };
  }, [visit, projectNotebookRef, portrait, cancelTurnAnimation]);

  const handlePageDown = (event: React.PointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (!event.isPrimary || event.button !== 0 || turningRef.current) return;
    const edge = target.closest<HTMLElement>('[data-page-grip]');
    const corner = Boolean(edge?.classList.contains('nb-corner-hit'));
    if (target.closest('button, a') && !corner) return;
    const mouse = event.pointerType === 'mouse';
    if (mouse && !edge) return;
    if (corner) suppressCornerClick.current = false;
    if (mouse && !corner) {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const paper = event.currentTarget.getBoundingClientRect();
    drag.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      lastX: event.clientX, time: performance.now(), velocity: 0, progress: 0,
      row: Math.max(0, Math.min(1, (event.clientY - paper.top) / Math.max(1, paper.height))),
      gripDirection: edge ? edge.dataset.pageGrip === 'previous' ? -1 : 1 : undefined,
      corner,
      vertical: 0, pageWidth: Math.max(1, paper.width), pageHeight: Math.max(1, paper.height),
    };
  };

  const handlePageMove = (event: React.PointerEvent<HTMLElement>) => {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    const dx = event.clientX - active.x;
    const dy = event.clientY - active.y;
    if (!active.direction && !active.corner && Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
      drag.current = null;
      return;
    }
    let ink: NotebookTurnInk | undefined;
    if (!active.direction) {
      const horizontal = Math.abs(dx) >= 11 && Math.abs(dx) >= Math.abs(dy) * 1.35;
      const liftCorner = active.corner && dy < -11;
      if (!horizontal && !liftCorner) return;
      const direction = liftCorner && active.gripDirection ? active.gripDirection : dx < 0 ? 1 : -1;
      if (active.gripDirection && direction !== active.gripDirection) return;
      const destination = currentIndexRef.current + direction;
      if (destination < 0 || destination >= visibleLenRef.current) {
        drag.current = null;
        return;
      }
      active.direction = direction;
      active.destination = destination;
      if (active.corner) suppressCornerClick.current = true;
      if (reducedMotion) return;
      ink = prepareTurn(currentIndexRef.current, destination, direction);
      if (!ink) {
        drag.current = null;
        return;
      }
      turningRef.current = true;
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (reducedMotion) return;
    const now = performance.now();
    const sign = -active.direction;
    active.velocity = (event.clientX - active.lastX) * sign / Math.max(12, now - active.time);
    active.time = now;
    active.lastX = event.clientX;
    const lift = active.corner ? Math.min(.17, Math.max(0, -dy / active.pageHeight)) : 0;
    active.progress = Math.max(.004, Math.min(.94, dx * sign / (active.pageWidth * .84) + lift));
    active.vertical = Math.max(-1, Math.min(1, dy / (active.pageHeight * .30)));
    renderTurnFrame(active.progress, active.direction, ink, { row: active.row, vertical: active.vertical, strength: 1 });
  };

  const finishPageDrag = (event: React.PointerEvent<HTMLElement>, cancelled = false) => {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    drag.current = null;
    const { direction, destination, progress } = active;
    if (!direction || destination === undefined) return;
    const distance = Math.abs(event.clientX - active.x);
    const flick = performance.now() - active.time < 100 && active.velocity > .35;
    const commit = !cancelled && (reducedMotion ? distance > 42 : progress >= .32 || (progress > .085 && flick));
    if (reducedMotion) {
      if (commit) navigateToIndex(destination);
      return;
    }
    const end = commit ? 1 : 0;
    const begun = performance.now();
    const duration = Math.max(130, Math.abs(end - progress) * 410);
    let queuedEntry = false;
    const settle = (now: number) => {
      const t = Math.min(1, (now - begun) / duration);
      if (commit && t >= .62 && t < 1 && !queuedEntry) {
        queuedEntry = true;
        setCurrentIndex(destination);
      }
      if (t < 1) {
        const grip: NotebookPageGrip = { row: active.row, vertical: active.vertical, strength: (1 - t) ** 2 };
        renderTurnFrame(progress + (end - progress) * (1 - (1 - t) ** 3), direction, undefined, grip);
        turnRafRef.current = requestAnimationFrame(settle);
        return;
      }
      turnRafRef.current = 0;
      finishPrintedTurn(commit ? destination : undefined, direction, () => {
        turningRef.current = false;
        if (targetIndexRef.current !== null) turnRafRef.current = requestAnimationFrame(runNextStep);
      });
    };
    turnRafRef.current = requestAnimationFrame(settle);
  };

  const clickPageCorner = (event: React.MouseEvent<HTMLButtonElement>, direction: 1 | -1) => {
    if (event.detail === 0 || !suppressCornerClick.current) stepBy(direction);
    suppressCornerClick.current = false;
  };

  const stopRoomWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
  };

  const isVisible = visit === 'open';
  const isClosing = visit === 'close' || visit === 'return';
  if (visit === 'idle') return null;
  if (visit === 'approach') {
    return <div className="nb-stage is-visible"><StepBackButton onClick={onSetDown} /></div>;
  }

  const isTocRtl = activeLang === 'fa';
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < visibleEntries.length - 1;
  const renderTocPage = () => (
    <aside
      className="nb-page nb-page-left"
      aria-label="Table of contents"
      dir={isTocRtl ? 'rtl' : 'ltr'}
      lang={activeLang}
      onPointerDown={portrait ? undefined : handlePageDown}
      onPointerMove={portrait ? undefined : handlePageMove}
      onPointerUp={portrait ? undefined : finishPageDrag}
      onPointerCancel={portrait ? undefined : event => finishPageDrag(event, true)}
      onLostPointerCapture={portrait ? undefined : event => finishPageDrag(event, true)}
    >
      {!portrait && hasPrev && <span className="nb-page-grip" data-page-grip="previous" aria-hidden="true" />}
      <div className={`nb-toc-kicker${isTocRtl ? ' is-fa' : ''}`} dir={portrait ? undefined : 'ltr'}>
        {!portrait && (
          <div className="nb-language-row" role="group" aria-label={ui.language}>
            {NOTEBOOK_LANGUAGES.map((language, index) => (
              <React.Fragment key={language.id}>
                {index > 0 && <span className="nb-language-separator" aria-hidden="true">·</span>}
                <button type="button" lang={language.id} aria-pressed={activeLang === language.id}
                  onClick={() => handleSelectLanguage(language.id)}>
                  <span dir={language.id === 'fa' ? 'rtl' : 'ltr'}>{language.label}</span>
                </button>
              </React.Fragment>
            ))}
          </div>
        )}
        <span dir="auto">{ui.entriesWord(visibleEntries.length)}</span>
      </div>
      <h2 className={`nb-toc-heading ${isTocRtl ? 'is-fa' : ''}`}>{ui.heading}</h2>
      <p className={`nb-toc-intro ${isTocRtl ? 'is-fa' : ''}`}>{ui.intro}</p>

      <div
        ref={tocScrollRef}
        className="nb-scroll"
        onWheel={stopRoomWheel}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <ol className="nb-toc-list">
          {visibleEntries.map((entry, idx) => {
            const isActive = entry.id === activeEntry?.id;
            const localized = resolveEntryForLang(entry, activeLang);
            const numLabel = entry.order !== undefined ? String(entry.order).padStart(2, '0') : String(idx + 1).padStart(2, '0');
            return (
              <li key={entry.id} className="nb-toc-item">
                <button
                  type="button"
                  className={`nb-toc-btn ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    navigateToIndex(idx, true);
                    if (portrait) {
                      setContentsOpen(false);
                      contentsButton.current?.focus();
                    }
                  }}
                >
                  <span className="nb-toc-meta">
                    <bdi dir="ltr">{numLabel}</bdi>
                  </span>
                  <span
                    className="nb-toc-title"
                    lang={localized.effectiveLang}
                    dir={localized.effectiveLang === 'fa' ? 'rtl' : 'ltr'}
                  >
                    {localized.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="nb-toc-footer" dir="ltr">
        <span>{isTouchViewport ? ui.mobileNavHint : ui.desktopNavHint}</span>
      </div>
    </aside>
  );

  const renderReadingPage = (index = safeIndex, staged = false) => {
    const activeEntry = visibleEntries[index];
    const resolvedActive = activeEntry ? resolveEntryForLang(activeEntry, activeLang) : null;
    const isReadingRtl = resolvedActive?.effectiveLang === 'fa';
  const category = activeEntry?.translations?.en?.place || resolvedActive?.location;
  const isMemory = category === 'Memories' || category === 'Erinnerungen' || category === 'خاطرات';
  const isReflection = activeEntry?.kind === 'thought' || category === 'Thoughts';
  const isFragment = activeEntry?.kind !== 'poem' && (resolvedActive?.blocks.length ?? 0) <= 2
    && (resolvedActive?.blocks.reduce((length, block) => length + block.text.length, 0) ?? 0) < 280;

    return <article
      className={`nb-page nb-page-right nb-entry-${activeEntry?.kind ?? 'entry'}${isMemory ? ' nb-memory' : ''}${isReflection ? ' nb-reflection' : ''}${isFragment ? ' nb-fragment' : ''}`}
      aria-label={resolvedActive ? resolvedActive.title : 'Reading page'}
      onPointerDown={staged ? undefined : handlePageDown}
      onPointerMove={staged ? undefined : handlePageMove}
      onPointerUp={staged ? undefined : finishPageDrag}
      onPointerCancel={staged ? undefined : event => finishPageDrag(event, true)}
      onLostPointerCapture={staged ? undefined : event => {
        // A touch transfers implicit capture from the text to the page once it starts turning.
        if (event.target === event.currentTarget) finishPageDrag(event, true);
      }}
    >
      {!staged && hasNext && <span className="nb-page-grip" data-page-grip="next" aria-hidden="true" />}
      {activeEntry && resolvedActive ? (
        <>
          <header
            className="nb-reading-header"
            dir={isReadingRtl ? 'rtl' : 'ltr'}
            lang={resolvedActive.effectiveLang}
          >
            <span>{resolvedActive.location || 'My Little World'}</span>
            <span>
              {activeEntry.persianDate && isReadingRtl ? (
                <>
                  {activeEntry.persianDate}
                  {activeEntry.writtenDate ? (
                    <>
                      {' '}
                      · <bdi dir="ltr">{activeEntry.writtenDate}</bdi>
                    </>
                  ) : null}
                </>
              ) : activeEntry.writtenDate ? (
                formatEntryDateLabel({ ...activeEntry, lang: resolvedActive.effectiveLang })
              ) : activeEntry.order !== undefined ? (
                <bdi dir="ltr">#{String(activeEntry.order).padStart(2, '0')}</bdi>
              ) : null}
            </span>
          </header>

          <div
            ref={staged ? undefined : readingScrollRef}
            className="nb-scroll nb-reading-body"
            tabIndex={portrait ? 0 : undefined}
            dir={isReadingRtl ? 'rtl' : 'ltr'}
            lang={resolvedActive.effectiveLang}
            onWheel={stopRoomWheel}
            onTouchMove={(e) => e.stopPropagation()}
          >
            <h3 className="nb-entry-title" lang={resolvedActive.effectiveLang}>
              {resolvedActive.title}
            </h3>

            {activeEntry.illustrationUrl && (
              <figure className="nb-entry-illustration">
                <img
                  src={activeEntry.illustrationUrl}
                  alt={activeEntry.illustrationAlt || resolvedActive.title}
                />
                {activeEntry.illustrationAlt && <figcaption>{activeEntry.illustrationAlt}</figcaption>}
              </figure>
            )}

            <div
              className={`nb-prose ${activeEntry.kind === 'poem' ? 'is-poem' : ''}`}
              lang={resolvedActive.effectiveLang}
            >
              {resolvedActive.blocks.map((block, idx) =>
                block.type === 'beyt' ? (
                  <div key={idx} className="nb-beyt">
                    <span>{block.text}</span>
                    <span className="nb-beyt-sep" aria-hidden="true">
                      ✦
                    </span>
                    <span>{block.secondHalf}</span>
                  </div>
                ) : (
                  <p key={idx}>{block.text}</p>
                )
              )}
            </div>
          </div>

          <footer className="nb-reading-footer" dir="ltr">
            <button
              type="button"
              className="nb-nav-btn"
              disabled={!hasPrev}
              onClick={() => stepBy(-1)}
              aria-label="Previous entry"
            >
              <ChevronLeft size={15} />
              <span>{ui.older}</span>
            </button>

            <span className="nb-page-num" aria-live={portrait ? 'polite' : undefined}
              dir={portrait && activeLang === 'fa' ? 'rtl' : undefined}>
              {ui.pageOf(index + 1, visibleEntries.length)}
            </span>

            <button
              type="button"
              className="nb-nav-btn"
              disabled={!hasNext}
              onClick={() => stepBy(1)}
              aria-label="Next entry"
            >
              <span>{ui.newer}</span>
              <ChevronRight size={15} />
            </button>
          </footer>

          <button
            type="button"
            className="nb-corner-hit is-prev"
            data-page-grip="previous"
            disabled={!hasPrev}
            onClick={event => clickPageCorner(event, -1)}
            aria-label="Turn back to previous page"
            title={ui.older}
          >
            <span className="nb-corner-curl" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="nb-corner-hit is-next"
            data-page-grip="next"
            disabled={!hasNext}
            onClick={event => clickPageCorner(event, 1)}
            aria-label="Turn forward to next page"
            title={ui.newer}
          >
            <span className="nb-corner-curl" aria-hidden="true" />
          </button>
        </>
      ) : (
        <div className="nb-scroll nb-reading-body">
          <EmptyState>No published entries yet.</EmptyState>
        </div>
      )}
    </article>;
  };

  return (
    <div
      className={`nb-stage ${isVisible ? 'is-visible' : ''} ${isClosing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Pages & Fragments — Amir's Notebook"
      onWheel={stopRoomWheel}
    >
      {isVisible && <SpatialExitSurface onExit={onSetDown} />}
      <StepBackButton onClick={onSetDown} disabled={!isVisible} />
      <div ref={bookmarkControl} className="nb-ribbon-control" hidden>
        <button ref={ribbonButton} type="button" className="nb-physical-ribbon"
          aria-label={bookmark ? bookmarkCopy.back : bookmarkCopy.save}
          disabled={!activeEntry || !isVisible}
          onClick={() => {
            if (!reducedMotion) projectNotebookRef.current?.()?.pulseRibbon();
            if (!bookmark && activeEntry) saveBookmark(activeEntry.id);
            else if (savedIndex >= 0) {
              setContentsOpen(false);
              navigateToIndex(savedIndex, true);
            } else {
              setBookmarkNotice(bookmarkCopy.missing);
              setBookmarkMenu(true);
            }
          }} />
      </div>
      <button
        ref={penControl}
        type="button"
        className="nb-physical-pen"
        aria-label={ui.penLabel}
        disabled={!isVisible}
        hidden
        onClick={(event) => {
          event.stopPropagation();
          if (!reducedMotion) projectNotebookRef.current?.()?.triggerPenClick();
        }}
      />
      <span className="nb-bookmark-notice" role="status" lang={activeLang} key={bookmarkNotice}>{bookmarkNotice}</span>

      <div
        ref={spreadRef}
        className={`nb-spread-anchor ${portrait ? 'is-portrait-page' : isTouchViewport ? 'is-compact-spread' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {portrait && (
          <>
            <button ref={contentsButton} type="button" className="nb-contents-bookmark" lang={activeLang}
              aria-expanded={contentsOpen} aria-controls="nb-portrait-contents"
              onClick={() => setContentsOpen(open => !open)}>
              <span>{contentsOpen ? ui.backToPage : ui.contents}</span>
            </button>
            <div className="nb-language-select" ref={languageControl} onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) setLanguageOpen(false);
            }}>
              <button ref={languageButton} className="nb-language-disclosure" type="button" lang={activeLang}
                aria-label={`${ui.language}: ${languageLabel}`}
                aria-expanded={languageOpen} aria-controls="nb-language-options"
                onClick={() => setLanguageOpen(open => !open)}>
                <span dir={activeLang === 'fa' ? 'rtl' : 'ltr'}>{languageLabel}</span>
                <ChevronDown size={12} aria-hidden="true" />
              </button>
              <div id="nb-language-options" className="nb-language-options" role="group"
                aria-label={ui.language} lang={activeLang} hidden={!languageOpen}>
                {NOTEBOOK_LANGUAGES.map(language => (
                  <button key={language.id} type="button" lang={language.id} dir={language.id === 'fa' ? 'rtl' : 'ltr'}
                    aria-pressed={activeLang === language.id}
                    onClick={() => {
                      handleSelectLanguage(language.id);
                      setLanguageOpen(false);
                      languageButton.current?.focus();
                    }}>
                    {language.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="nb-saved-control" lang={activeLang} onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== ribbonButton.current) setBookmarkMenu(false);
        }}>
          <button ref={bookmarkButton} type="button" className="nb-saved-button" aria-label={bookmarkCopy.manage}
            aria-expanded={bookmarkMenu} aria-controls="nb-saved-options" onClick={() => setBookmarkMenu(open => !open)}>
            <Bookmark size={15} fill={bookmark ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
          <div className="nb-saved-options" id="nb-saved-options" hidden={!bookmarkMenu}>
            {bookmark && <button type="button" disabled={savedIndex < 0} onClick={() => {
              setBookmarkMenu(false);
              setContentsOpen(false);
              navigateToIndex(savedIndex, true);
              bookmarkButton.current?.focus();
            }}>{bookmarkCopy.back}</button>}
            <button type="button" disabled={!activeEntry} onClick={() => {
              if (activeEntry) saveBookmark(activeEntry.id);
              bookmarkButton.current?.focus();
            }}>{bookmark ? bookmarkCopy.replace : bookmarkCopy.save}</button>
            {bookmark && <button type="button" onClick={() => {
              saveBookmark(null);
              bookmarkButton.current?.focus();
            }}>{bookmarkCopy.remove}</button>}
          </div>
        </div>
        <div className="nb-book-viewport">
          <div className="nb-book-cover-frame">
            <div className="nb-book-surface">
              <div id={portrait ? "nb-portrait-contents" : undefined} className="nb-page-slot nb-slot-left"
                hidden={portrait && !contentsOpen}>{renderTocPage()}</div>
              <div className="nb-page-slot nb-slot-right" hidden={portrait && contentsOpen}>{renderReadingPage()}</div>
            </div>
          </div>
        </div>
        {inkEntries && <div ref={inkCopies} className="nb-ink-stage" inert aria-hidden="true">
          {renderReadingPage(inkEntries[0], true)}
          {renderReadingPage(inkEntries[1], true)}
          <div className="nb-ink-contents" />
        </div>}
      </div>
    </div>
  );
};
