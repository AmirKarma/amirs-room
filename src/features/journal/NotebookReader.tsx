import { EmptyState, StepBackButton } from '../../components/ui/RoomControls';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { screenTransform } from '../../lib/tvApproach';
import { isPortraitNotebook, type NotebookSpreadProjection, type NotebookTurnFrame, type NotebookVisit } from '../../lib/notebookApproach';
import {
  formatEntryDateLabel,
  resolveEntryForLang,
  type JournalEntry,
  type JournalLang,
} from './types';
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

const LANG_TABS: { id: JournalLang; label: string; isFa?: boolean }[] = [
  { id: 'en', label: 'English' },
  { id: 'de', label: 'Deutsch' },
  { id: 'fa', label: 'فارسی', isFa: true },
];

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
  },
};

function updateTurnVisibility(spread: HTMLElement | null, progress = 0, direction: 1 | -1 = 1) {
  if (!spread) return;
  if (progress === 0 || progress === 1) {
    spread.style.removeProperty('--nb-reading-opacity');
    spread.style.removeProperty('--nb-contents-coverage');
    return;
  }
  const unit = (value: number) => Math.max(0, Math.min(1, value));
  const departure = direction === 1 ? 1 - unit(progress / .13) : 1 - unit((progress - .27) / .23);
  const arrival = direction === 1 ? unit((progress - .42) / .26) : unit((progress - .85) / .15);
  const leftTurn = direction === 1 ? progress : 1 - progress;
  const coverage = Math.min(unit((leftTurn - .5) * 3.8), unit((1 - leftTurn) * 8));
  spread.style.setProperty('--nb-reading-opacity', String(Math.max(departure, arrival)));
  spread.style.setProperty('--nb-contents-coverage', `${coverage * 100}%`);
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
  const resolvedActive = activeEntry ? resolveEntryForLang(activeEntry, activeLang) : null;
  const ui = UI_COPY[activeLang];
  const languageLabel = LANG_TABS.find(tab => tab.id === activeLang)?.label ?? activeLang;

  // Refs for smooth multi-page accelerated flip queue
  const currentIndexRef = useRef(safeIndex);
  currentIndexRef.current = safeIndex;
  const visibleLenRef = useRef(visibleEntries.length);
  visibleLenRef.current = visibleEntries.length;

  const targetIndexRef = useRef<number | null>(null);
  const turnRafRef = useRef<number>(0);
  const turningRef = useRef(false);
  const jumpToEntryRef = useRef(false);
  const inkCanvas = useRef<HTMLCanvasElement | null>(null);

  const readingScrollRef = useRef<HTMLDivElement | null>(null);
  const tocScrollRef = useRef<HTMLDivElement | null>(null);
  const spreadRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);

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

  // Reset vertical scroll position when switching entries
  useEffect(() => {
    if (readingScrollRef.current) {
      readingScrollRef.current.scrollTop = 0;
    }
  }, [activeEntry?.id]);

  const cancelTurnAnimation = useCallback(() => {
    if (turnRafRef.current) {
      cancelAnimationFrame(turnRafRef.current);
      turnRafRef.current = 0;
    }
    turningRef.current = false;
    targetIndexRef.current = null;
    jumpToEntryRef.current = false;
    updateTurnVisibility(spreadRef.current);
    onPageTurnFrame(0, 1);
  }, [onPageTurnFrame]);

  useEffect(() => {
    if (visit === 'close' || visit === 'return' || visit === 'idle') {
      cancelTurnAnimation();
    }
  }, [visit, cancelTurnAnimation]);

  useEffect(() => () => cancelTurnAnimation(), [cancelTurnAnimation]);

  const runNextStep = useCallback(() => {
    const goal = targetIndexRef.current;
    const len = visibleLenRef.current;
    if (goal === null || len === 0) {
      turningRef.current = false;
      updateTurnVisibility(spreadRef.current);
      onPageTurnFrame(0, 1);
      return;
    }

    const clampedGoal = Math.min(Math.max(0, goal), len - 1);
    const cur = currentIndexRef.current;
    const delta = clampedGoal - cur;
    if (delta === 0) {
      targetIndexRef.current = null;
      turningRef.current = false;
      updateTurnVisibility(spreadRef.current);
      onPageTurnFrame(0, 1);
      return;
    }

    const direction: 1 | -1 = delta > 0 ? 1 : -1;
    const absSteps = Math.abs(delta);
    const nextIdx = jumpToEntryRef.current ? clampedGoal : cur + direction;
    jumpToEntryRef.current = false;

    if (reducedMotion) {
      currentIndexRef.current = clampedGoal;
      setCurrentIndex(clampedGoal);
      targetIndexRef.current = null;
      turningRef.current = false;
      onPageTurnFrame(0, 1);
      return;
    }

    const paintInk = () => {
      const canvas = inkCanvas.current ??= Object.assign(document.createElement('canvas'), { width: 384, height: 512 });
      return spreadRef.current && paintTurningInk(spreadRef.current, canvas) ? canvas : undefined;
    };
    const durationMs = absSteps === 1 ? 540 : absSteps === 2 ? 350 : 230;
    turningRef.current = true;
    let ink = direction > 0 ? paintInk() : undefined;
    let incomingPainted = false;
    const startMs = performance.now();
    let swapped = false;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startMs) / durationMs);

      const contentWasSwapped = swapped;
      if (!swapped && p >= .42) {
        swapped = true;
        currentIndexRef.current = nextIdx;
        setCurrentIndex(nextIdx);
      }

      if (direction < 0 && contentWasSwapped && !incomingPainted && p > .58 && p < .96) {
        incomingPainted = true;
        ink = paintInk();
      }
      onPageTurnFrame(p, direction, ink);
      ink = undefined;
      updateTurnVisibility(spreadRef.current, p, direction);

      if (p < 1) {
        turnRafRef.current = requestAnimationFrame(tick);
      } else {
        turnRafRef.current = 0;
        if (!swapped) {
          currentIndexRef.current = nextIdx;
          setCurrentIndex(nextIdx);
        }
        if (targetIndexRef.current !== null && targetIndexRef.current !== nextIdx) {
          runNextStep();
        } else {
          targetIndexRef.current = null;
          turningRef.current = false;
          updateTurnVisibility(spreadRef.current);
          onPageTurnFrame(0, 1);
        }
      }
    };

    onPageTurnFrame(0, direction);
    turnRafRef.current = requestAnimationFrame(tick);
  }, [onPageTurnFrame, reducedMotion]);

  const navigateToIndex = useCallback(
    (targetIdx: number, jumpToEntry = false) => {
      const len = visibleLenRef.current;
      if (len === 0) return;
      const clamped = Math.min(Math.max(0, targetIdx), len - 1);
      if (clamped === currentIndexRef.current && !turningRef.current) return;

      targetIndexRef.current = clamped;
      jumpToEntryRef.current = jumpToEntry;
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
      if (e.key === 'ArrowLeft' && !contentsOpen && !languageOpen) {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === 'ArrowRight' && !contentsOpen && !languageOpen) {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'Escape' && !e.repeat) {
        e.preventDefault();
        if (languageOpen) {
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
  }, [visit, stepBy, onSetDown, contentsOpen, languageOpen, portrait]);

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
        raf = requestAnimationFrame(align);
        return;
      }
      const layoutW = portrait ? Math.round(proj.widthPx) : vw <= 768 ? 640 : Math.max(760, Math.min(980, Math.round(proj.widthPx)));
      const layoutH = Math.round(layoutW * proj.heightPx / proj.widthPx);
      el.style.width = `${layoutW}px`;
      el.style.height = `${layoutH}px`;
      el.style.transform = screenTransform(proj.quad, new DOMRect(0, 0, layoutW, layoutH));
      el.setAttribute('data-paper-aligned', '');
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

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      t: performance.now(),
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    const dt = performance.now() - start.t;
    if (dt > 700) return;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      if (dx < 0) stepBy(1);
      else stepBy(-1);
    }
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
  const isReadingRtl = resolvedActive?.effectiveLang === 'fa';
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < visibleEntries.length - 1;
  const category = activeEntry?.translations?.en?.place || resolvedActive?.location;
  const isMemory = category === 'Memories' || category === 'Erinnerungen' || category === 'خاطرات';
  const isReflection = activeEntry?.kind === 'thought' || category === 'Thoughts';
  const isFragment = activeEntry?.kind !== 'poem' && (resolvedActive?.blocks.length ?? 0) <= 2
    && (resolvedActive?.blocks.reduce((length, block) => length + block.text.length, 0) ?? 0) < 280;

  const renderTocPage = () => (
    <aside
      className="nb-page nb-page-left"
      aria-label="Table of contents"
      dir={isTocRtl ? 'rtl' : 'ltr'}
      lang={activeLang}
    >
      <div className={`nb-toc-kicker ${isTocRtl ? 'is-fa' : ''}`}>
        <span>{ui.entriesWord(visibleEntries.length)}</span>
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

  const renderReadingPage = () => (
    <article
      className={`nb-page nb-page-right nb-entry-${activeEntry?.kind ?? 'entry'}${isMemory ? ' nb-memory' : ''}${isReflection ? ' nb-reflection' : ''}${isFragment ? ' nb-fragment' : ''}`}
      aria-label={resolvedActive ? resolvedActive.title : 'Reading page'}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => { touchStartRef.current = null; }}
    >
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
            ref={readingScrollRef}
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
              {ui.pageOf(safeIndex + 1, visibleEntries.length)}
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
            disabled={!hasPrev}
            onClick={() => stepBy(-1)}
            aria-label="Turn back to previous page"
            title={ui.older}
          >
            <span className="nb-corner-curl" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="nb-corner-hit is-next"
            disabled={!hasNext}
            onClick={() => stepBy(1)}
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
    </article>
  );

  return (
    <div
      className={`nb-stage ${isVisible ? 'is-visible' : ''} ${isClosing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Pages & Fragments — Amir's Notebook"
      onWheel={stopRoomWheel}
    >
      <StepBackButton onClick={onSetDown} disabled={!isVisible} />

      <div
        ref={spreadRef}
        className={`nb-spread-anchor ${portrait ? 'is-portrait-page' : isTouchViewport ? 'is-compact-spread' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {portrait ? (
          <>
            <button ref={contentsButton} type="button" className="nb-contents-bookmark" lang={activeLang}
              aria-expanded={contentsOpen} aria-controls="nb-portrait-contents"
              onClick={() => setContentsOpen(open => !open)}>
              <span><Bookmark size={12} aria-hidden="true" />{contentsOpen ? ui.backToPage : ui.contents}</span>
            </button>
            <div className="nb-portrait-language" ref={languageControl} onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) setLanguageOpen(false);
            }}>
              <button ref={languageButton} className="nb-language-disclosure" type="button" lang={activeLang}
                aria-label={`${ui.language}: ${languageLabel}`}
                aria-expanded={languageOpen} aria-controls="nb-portrait-languages"
                onClick={() => setLanguageOpen(open => !open)}>
                <span>{languageLabel}</span>
                <ChevronDown size={12} aria-hidden="true" />
              </button>
              <div id="nb-portrait-languages" className="nb-portrait-language-options" role="group"
                aria-label={ui.language} hidden={!languageOpen}>
                {LANG_TABS.map(tab => (
                  <button key={tab.id} type="button" lang={tab.id} dir={tab.isFa ? 'rtl' : 'ltr'}
                    aria-pressed={activeLang === tab.id}
                    onClick={() => {
                      handleSelectLanguage(tab.id);
                      setLanguageOpen(false);
                      languageButton.current?.focus();
                    }}>
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : <div className="nb-bookmarks">
          <div className="nb-language-tabs" role="tablist" aria-label="Notebook languages">
          {LANG_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeLang === tab.id}
              className={`nb-bookmark-tab tab-${tab.id} ${activeLang === tab.id ? 'is-active' : ''} ${tab.isFa ? 'is-fa' : ''}`}
              onClick={() => handleSelectLanguage(tab.id)}
            >
              {tab.label}
            </button>
          ))}
          </div>
        </div>}

        <div className="nb-book-viewport">
          <div className="nb-book-cover-frame">
            <div className="nb-book-surface">
              <div id={portrait ? "nb-portrait-contents" : undefined} className="nb-page-slot nb-slot-left"
                hidden={portrait && !contentsOpen}>{renderTocPage()}</div>
              <div className="nb-page-slot nb-slot-right" hidden={portrait && contentsOpen}>{renderReadingPage()}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
