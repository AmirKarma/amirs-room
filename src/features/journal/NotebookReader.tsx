import { EmptyState, StepBackButton } from '../../components/ui/RoomControls';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { screenTransform } from '../../lib/tvApproach';
import { isPortraitNotebook, type NotebookSpreadProjection, type NotebookVisit } from '../../lib/notebookApproach';
import {
  formatEntryDateLabel,
  resolveEntryForLang,
  type JournalEntry,
  type JournalLang,
} from './types';
import './notebookReader.css';

export interface NotebookReaderProps {
  entries: JournalEntry[];
  visit: NotebookVisit;
  reducedMotion: boolean;
  initialEntryId: string | null;
  initialFilter: JournalLang;
  projectNotebookRef: React.RefObject<(() => NotebookSpreadProjection | null) | null>;
  onPageTurnFrame: (progress: number, direction: 1 | -1) => void;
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
    kicker: string;
    heading: string;
    intro: string;
    entriesWord: (n: number) => string;
    contents: string;
    backToPage: string;
    older: string;
    newer: string;
    pageOf: (cur: number, total: number) => string;
    setDown: string;
    orderHint: string;
    desktopNavHint: string;
    mobileNavHint: string;
  }
> = {
  en: {
    kicker: 'MY THOUGHTS · NOTEBOOK',
    heading: 'Pages & Fragments',
    intro: 'Poems, memories, thoughts, and stories from My Little World—read in English, German, or original Persian.',
    entriesWord: (n) => `${n} ${n === 1 ? 'entry' : 'entries'}`,
    contents: 'Contents',
    backToPage: 'Back to page',
    older: 'Prev',
    newer: 'Next',
    pageOf: (cur, total) => `Page ${cur} / ${total}`,
    setDown: 'Set down',
    orderHint: '01 → 25',
    desktopNavHint: '← / → keys to turn',
    mobileNavHint: 'Swipe left or right to turn',
  },
  de: {
    kicker: 'MEINE GEDANKEN · NOTIZBUCH',
    heading: 'Seiten & Fragmente',
    intro: 'Gedichte, Erinnerungen, Gedanken und Geschichten aus meiner kleinen Welt — auf Deutsch, Englisch oder Persisch.',
    entriesWord: (n) => `${n} ${n === 1 ? 'Eintrag' : 'Einträge'}`,
    contents: 'Inhalt',
    backToPage: 'Zur Seite',
    older: 'Zurück',
    newer: 'Weiter',
    pageOf: (cur, total) => `Seite ${cur} / ${total}`,
    setDown: 'Weglegen',
    orderHint: '01 → 25',
    desktopNavHint: '← / → zum Blättern',
    mobileNavHint: 'Wischen zum Blättern',
  },
  fa: {
    kicker: 'دفترِ یادداشت · جهانِ کوچکِ من',
    heading: 'جهان کوچک من',
    intro: 'گزیده‌ای از شعرها، خاطرات، اندیشه‌ها و داستان‌ها — به فارسی اصلی، انگلیسی و آلمانی.',
    entriesWord: (n) => `${n} نوشته`,
    contents: 'فهرست',
    backToPage: 'بازگشت به متن',
    older: 'قبلی',
    newer: 'بعدی',
    pageOf: (cur, total) => `صفحه ${cur} از ${total}`,
    setDown: 'بستن دفتر',
    orderHint: '۰۱ ← ۲۵',
    desktopNavHint: '← / → برای ورق زدن',
    mobileNavHint: 'برای ورق زدن بکشید',
  },
};

const CURVE_STRIPS = 7;

interface TurnVisualState {
  active: boolean;
  progress: number;
  direction: 1 | -1;
  remainingSteps: number;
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

  // Refs for smooth multi-page accelerated flip queue
  const currentIndexRef = useRef(safeIndex);
  currentIndexRef.current = safeIndex;
  const visibleLenRef = useRef(visibleEntries.length);
  visibleLenRef.current = visibleEntries.length;

  const targetIndexRef = useRef<number | null>(null);
  const turnRafRef = useRef<number>(0);
  const turningRef = useRef(false);
  const [turnVisual, setTurnVisual] = useState<TurnVisualState>({
    active: false,
    progress: 0,
    direction: 1,
    remainingSteps: 0,
  });

  const readingScrollRef = useRef<HTMLDivElement | null>(null);
  const tocScrollRef = useRef<HTMLDivElement | null>(null);
  const spreadRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);

  useEffect(() => {
    const onResize = () => {
      setIsTouchViewport(window.innerWidth <= 768);
      const next = isPortraitNotebook(window.innerWidth, window.innerHeight);
      setPortrait(next);
      if (!next) setContentsOpen(false);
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
    setTurnVisual({ active: false, progress: 0, direction: 1, remainingSteps: 0 });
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
      setTurnVisual({ active: false, progress: 0, direction: 1, remainingSteps: 0 });
      onPageTurnFrame(0, 1);
      return;
    }

    const clampedGoal = Math.min(Math.max(0, goal), len - 1);
    const cur = currentIndexRef.current;
    const delta = clampedGoal - cur;
    if (delta === 0) {
      targetIndexRef.current = null;
      turningRef.current = false;
      setTurnVisual({ active: false, progress: 0, direction: 1, remainingSteps: 0 });
      onPageTurnFrame(0, 1);
      return;
    }

    const direction: 1 | -1 = delta > 0 ? 1 : -1;
    const absSteps = Math.abs(delta);
    // For very distant TOC jumps across 25 entries, cap intermediate animated flips at 4 crisp turns
    const jumpStep = absSteps > 5 ? Math.ceil(absSteps / 4) * direction : direction;
    const nextIdx =
      direction === 1
        ? Math.min(clampedGoal, cur + jumpStep)
        : Math.max(clampedGoal, cur + jumpStep);

    if (reducedMotion) {
      currentIndexRef.current = clampedGoal;
      setCurrentIndex(clampedGoal);
      targetIndexRef.current = null;
      turningRef.current = false;
      onPageTurnFrame(0, 1);
      return;
    }

    const durationMs = absSteps === 1 ? 520 : absSteps === 2 ? 320 : 190;
    turningRef.current = true;
    const startMs = performance.now();
    let swapped = false;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startMs) / durationMs);

      if (!swapped && p >= 0.42) {
        swapped = true;
        currentIndexRef.current = nextIdx;
        setCurrentIndex(nextIdx);
      }

      onPageTurnFrame(p, direction);
      setTurnVisual({ active: true, progress: p, direction, remainingSteps: absSteps });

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
          setTurnVisual({ active: false, progress: 0, direction: 1, remainingSteps: 0 });
          onPageTurnFrame(0, 1);
        }
      }
    };

    turnRafRef.current = requestAnimationFrame(tick);
  }, [onPageTurnFrame, reducedMotion]);

  const navigateToIndex = useCallback(
    (targetIdx: number) => {
      const len = visibleLenRef.current;
      if (len === 0) return;
      const clamped = Math.min(Math.max(0, targetIdx), len - 1);
      if (clamped === currentIndexRef.current && !turningRef.current) return;

      targetIndexRef.current = clamped;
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
    if (visit !== 'open') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && !contentsOpen) {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === 'ArrowRight' && !contentsOpen) {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'Escape' && !e.repeat) {
        e.preventDefault();
        if (portrait && contentsOpen) { setContentsOpen(false); contentsButton.current?.focus(); }
        else onSetDown();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [visit, stepBy, onSetDown, contentsOpen, portrait]);

  useLayoutEffect(() => {
    const el = spreadRef.current;
    if (!el || visit !== 'open') return;

    let raf = 0;
    const align = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const proj = projectNotebookRef.current?.();
      if (portrait) {
        el.style.removeProperty('width');
        el.style.removeProperty('height');
        el.style.removeProperty('transform');
        el.style.setProperty('--nb-reader-top', proj ? `${proj.centerY + proj.heightPx * .25}px` : '28dvh');
        return;
      }
      el.style.removeProperty('--nb-reader-top');
      if (proj && proj.widthPx > 100 && proj.heightPx > 70) {
        // Unified proportional scaling: keep the exact same 2-page laptop book layout on EVERY screen size,
        // scaling cleanly via matrix3d onto the real 3D open notebook on the oak desk!
        const layoutW = vw <= 768 ? 640 : Math.max(760, Math.min(980, Math.round(proj.widthPx)));
        const layoutH = Math.round(layoutW * (proj.heightPx / Math.max(1, proj.widthPx)));
        el.style.width = `${layoutW}px`;
        el.style.height = `${layoutH}px`;
        const bounds = new DOMRect(0, 0, layoutW, layoutH);
        el.style.transform = screenTransform(proj.quad, bounds);
      } else {
        const baseW = vw <= 768 ? 640 : 860;
        const baseH = Math.round(baseW / 1.42);
        const scale = Math.min((vw - 16) / baseW, (vh - 96) / baseH, 1.05);
        const tx = (vw - baseW * scale) * 0.5;
        const ty = (vh - baseH * scale) * 0.5;
        el.style.width = `${baseW}px`;
        el.style.height = `${baseH}px`;
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      }
    };

    align();
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(align);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [visit, projectNotebookRef, portrait]);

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
  if (visit === 'idle' || visit === 'approach') return null;

  const isTocRtl = activeLang === 'fa';
  const isReadingRtl = resolvedActive?.effectiveLang === 'fa';
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < visibleEntries.length - 1;

  const renderCurvedTurnOverlay = () => {
    if (!turnVisual.active || reducedMotion) return null;
    if (portrait) {
      return <div className="nb-portrait-turn" aria-hidden="true" style={{
        opacity: Math.sin(turnVisual.progress * Math.PI) * .28,
        transform: `translateX(${(turnVisual.progress - .5) * 145 * -turnVisual.direction}%)`,
      }} />;
    }
    const p = turnVisual.progress;
    const dir = turnVisual.direction;
    const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const bend = Math.sin(p * Math.PI);
    const sweepAngle = dir === 1 ? -eased * 180 : eased * 180;
    const shadowAlpha = Math.sin(p * Math.PI) * 0.24;

    return (
      <div className="nb-turn-stage" aria-hidden="true">
        <div
          className="nb-turn-cast-shadow"
          style={{
            left: dir === 1 ? `${(1 - eased) * 50}%` : `${eased * 50}%`,
            background:
              dir === 1
                ? `linear-gradient(90deg, rgba(44,30,18,${shadowAlpha.toFixed(3)}) 0%, rgba(44,30,18,0) 72%)`
                : `linear-gradient(270deg, rgba(44,30,18,${shadowAlpha.toFixed(3)}) 0%, rgba(44,30,18,0) 72%)`,
          }}
        />
        <div
          className={`nb-turn-leaf ${dir === 1 ? 'from-right' : 'from-left'}`}
          style={{
            transform: `rotateY(${sweepAngle.toFixed(2)}deg) skewY(${(dir * -bend * 2.2).toFixed(2)}deg)`,
          }}
        >
          {Array.from({ length: CURVE_STRIPS }).map((_, idx) => {
            const frac = idx / CURVE_STRIPS;
            const stripW = 100 / CURVE_STRIPS + 0.5;
            const leftPct = dir === 1 ? frac * 100 : (1 - (idx + 1) / CURVE_STRIPS) * 100;
            const shade = Math.round(244 - Math.sin(frac * Math.PI) * bend * 28 - frac * bend * 10);
            const gShade = Math.round(234 - Math.sin(frac * Math.PI) * bend * 26 - frac * bend * 9);
            const bShade = Math.round(212 - Math.sin(frac * Math.PI) * bend * 22 - frac * bend * 8);
            const curlRot = dir * bend * (idx * 3.2);
            return (
              <div
                key={idx}
                className="nb-turn-strip"
                style={{
                  left: `${leftPct}%`,
                  width: `${stripW}%`,
                  background: `rgb(${shade}, ${gShade}, ${bShade})`,
                  transform: `translateZ(${(Math.sin(frac * Math.PI) * bend * 14).toFixed(1)}px) rotateY(${curlRot.toFixed(1)}deg)`,
                }}
              />
            );
          })}
        </div>
      </div>
    );
  };

  const renderTocPage = () => (
    <aside
      className="nb-page nb-page-left"
      aria-label="Table of contents"
      dir={isTocRtl ? 'rtl' : 'ltr'}
      lang={activeLang}
    >
      <div className={`nb-toc-kicker ${isTocRtl ? 'is-fa' : ''}`}>
        <span>{ui.kicker}</span>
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
                  className={`nb-toc-btn ${isActive ? 'is-active' : ''} ${localized.effectiveLang === 'fa' ? 'is-rtl-item' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    navigateToIndex(idx);
                    if (portrait) {
                      setContentsOpen(false);
                      contentsButton.current?.focus();
                    }
                  }}
                >
                  <span className="nb-toc-meta">
                    <span>
                      <bdi dir="ltr">{numLabel}</bdi>
                      {localized.location ? ` · ${localized.location}` : ''}
                    </span>
                    {entry.writtenDate ? (
                      <span className="nb-toc-lang">{formatEntryDateLabel(entry)}</span>
                    ) : null}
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
        <span>{ui.orderHint}</span>
        <span>{isTouchViewport ? ui.mobileNavHint : ui.desktopNavHint}</span>
      </div>
    </aside>
  );

  const renderReadingPage = () => (
    <article
      className="nb-page nb-page-right"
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

            <span className="nb-page-num">{ui.pageOf(safeIndex + 1, visibleEntries.length)}</span>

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
        <div className="nb-bookmarks">
          {portrait && <button ref={contentsButton} type="button" className="nb-bookmark-tab nb-contents-tab"
            aria-expanded={contentsOpen} aria-controls="nb-portrait-contents"
            onClick={() => setContentsOpen(open => !open)}>
            {contentsOpen ? ui.backToPage : ui.contents}
          </button>}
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
        </div>

        <div className="nb-book-viewport">
          <div className="nb-book-cover-frame">
            <div className="nb-book-surface">
              <div id={portrait ? "nb-portrait-contents" : undefined} className="nb-page-slot nb-slot-left" hidden={portrait && !contentsOpen}>{renderTocPage()}</div>
              <div className="nb-spine-shadow" aria-hidden="true" />
              <div className="nb-olive-ribbon" aria-hidden="true" />
              <div className="nb-page-slot nb-slot-right" hidden={portrait && contentsOpen}>{renderReadingPage()}</div>
              {renderCurvedTurnOverlay()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
