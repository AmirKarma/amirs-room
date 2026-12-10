import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { screenTransform } from '../../lib/tvApproach';
import type { NotebookSpreadProjection, NotebookVisit } from '../../lib/notebookApproach';
import {
  formatEntryDateLabel,
  languageBadgeLabel,
  type JournalEntry,
  type JournalLang,
} from './types';
import './notebookReader.css';

export interface NotebookReaderProps {
  entries: JournalEntry[];
  visit: NotebookVisit;
  reducedMotion: boolean;
  initialEntryId: string | null;
  initialFilter: 'all' | JournalLang;
  projectNotebookRef: React.RefObject<(() => NotebookSpreadProjection | null) | null>;
  onPageTurnFrame: (progress: number, direction: 1 | -1) => void;
  onPersistSelection: (entryId: string, filter: 'all' | JournalLang) => void;
  onSetDown: () => void;
}

const LANG_TABS: { id: 'all' | JournalLang; label: string; isFa?: boolean }[] = [
  { id: 'all', label: 'All' },
  { id: 'fa', label: 'فارسی', isFa: true },
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'English' },
];

const CURVE_STRIPS = 7;

interface TurnVisualState {
  active: boolean;
  progress: number; // 0..1
  direction: 1 | -1; // +1 = forward (next/newer), -1 = backward (prev/older)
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
  const [filter, setFilter] = useState<'all' | JournalLang>(initialFilter);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [mobileShowToc, setMobileShowToc] = useState(false);

  const visibleEntries = useMemo(
    () => (filter === 'all' ? entries : entries.filter((e) => e.lang === filter)),
    [entries, filter]
  );

  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    const initialList =
      initialFilter === 'all' ? entries : entries.filter((e) => e.lang === initialFilter);
    if (initialEntryId) {
      const found = initialList.findIndex((e) => e.id === initialEntryId);
      if (found >= 0) return found;
    }
    return 0;
  });

  // Keep index valid if entries or filter change
  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, visibleEntries.length - 1));
  const activeEntry: JournalEntry | undefined = visibleEntries[safeIndex];

  // Refs for smooth multi-page accelerated flip queue (handles rapid clicks cleanly!)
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

  // Track responsive viewport breakpoint
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Persist selected entry ID & language filter so reopening restores the exact page
  useEffect(() => {
    if (activeEntry) {
      onPersistSelection(activeEntry.id, filter);
    }
  }, [activeEntry, filter, onPersistSelection]);

  // Reset vertical scroll position whenever the selected entry changes
  useEffect(() => {
    if (readingScrollRef.current) {
      readingScrollRef.current.scrollTop = 0;
    }
  }, [activeEntry?.id]);

  // Stop any running page-turn animation cleanly when closing or unmounting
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

  // Core multi-page physical page-turn runner (accelerates for distant TOC jumps!)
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
    const nextIdx = cur + direction;

    if (reducedMotion) {
      currentIndexRef.current = clampedGoal;
      setCurrentIndex(clampedGoal);
      targetIndexRef.current = null;
      turningRef.current = false;
      onPageTurnFrame(0, 1);
      return;
    }

    // Accelerate multi-page jumps so visitors never wait unnecessarily
    const durationMs = absSteps === 1 ? 520 : absSteps === 2 ? 320 : 200;
    turningRef.current = true;
    const startMs = performance.now();
    let swapped = false;

    const tick = (now: number) => {
      const p = Math.min(1, (now - startMs) / durationMs);

      // Reveal the next page underneath as the lifted leaf crosses the spine!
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
        // Check if there are more pages in the queue (or if user clicked a new target mid-flip)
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

  const handleSelectLanguage = (nextLang: 'all' | JournalLang) => {
    if (nextLang === filter) return;
    cancelTurnAnimation();
    const nextList = nextLang === 'all' ? entries : entries.filter((e) => e.lang === nextLang);
    const keepIdx = activeEntry ? nextList.findIndex((e) => e.id === activeEntry.id) : -1;
    setFilter(nextLang);
    const resolvedIdx = keepIdx >= 0 ? keepIdx : 0;
    currentIndexRef.current = resolvedIdx;
    setCurrentIndex(resolvedIdx);
  };

  // Keyboard navigation: Left = older (-1), Right = newer (+1), Escape = Set down
  useEffect(() => {
    if (visit !== 'open') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onSetDown();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visit, stepBy, onSetDown]);

  // Align desktop HTML spread precisely to the projected 3D open notebook corners
  useLayoutEffect(() => {
    const el = spreadRef.current;
    if (!el || isMobile || visit !== 'open') return;

    let raf = 0;
    const align = () => {
      const proj = projectNotebookRef.current?.();
      if (proj && proj.widthPx > 120 && proj.heightPx > 90) {
        // Choose crisp readable layout box scaled smoothly via matrix3d onto the exact 3D quad
        const layoutW = Math.max(760, Math.min(980, Math.round(proj.widthPx)));
        const layoutH = Math.round(layoutW * (proj.heightPx / Math.max(1, proj.widthPx)));
        el.style.width = `${layoutW}px`;
        el.style.height = `${layoutH}px`;
        const bounds = new DOMRect(0, 0, layoutW, layoutH);
        const matrix = screenTransform(proj.quad, bounds);
        el.style.transform = matrix;
      } else {
        // Fallback centered spread matching natural book aspect ratio
        const w = Math.min(920, window.innerWidth * 0.84);
        const h = Math.min(640, w / 1.42, window.innerHeight * 0.78);
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.transform = `translate3d(${(window.innerWidth - w) / 2}px, ${(window.innerHeight - h) / 2}px, 0)`;
      }
    };

    align();
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(align);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [isMobile, visit, projectNotebookRef]);

  // Mobile horizontal swipe detection (strictly separated from vertical scroll!)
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
    // Horizontal swipe only when clearly horizontal (prevents accidental flips while scrolling!)
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) stepBy(1); // Swipe left -> next newer entry
      else stepBy(-1); // Swipe right -> previous older entry
    }
  };

  const stopRoomWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
  };

  const isVisible = visit === 'open';
  const isClosing = visit === 'close' || visit === 'return';
  if (visit === 'idle' || visit === 'approach') return null;

  const isRtl = activeEntry?.lang === 'fa';
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < visibleEntries.length - 1;

  // Compute multi-strip curved paper leaf visuals for the CSS 3D overlay
  const renderCurvedTurnOverlay = () => {
    if (!turnVisual.active || reducedMotion) return null;
    const p = turnVisual.progress;
    const dir = turnVisual.direction;
    const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const bend = Math.sin(p * Math.PI);
    const sweepAngle = dir === 1 ? -eased * 180 : eased * 180;
    const shadowAlpha = Math.sin(p * Math.PI) * 0.24;

    return (
      <div className="nb-turn-stage" aria-hidden="true">
        {/* Moving soft shadow cast onto underlying pages */}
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
        {/* Articulated multi-strip curved paper sheet */}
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
            // Subtle progressive cylindrical shading across strips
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
    <aside className="nb-page nb-page-left" aria-label="Table of contents">
      <div className="nb-toc-kicker">
        <span>MY THOUGHTS · NOTEBOOK</span>
        <span>
          {visibleEntries.length} {visibleEntries.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>
      <h2 className="nb-toc-heading">Pages &amp; Fragments</h2>
      <p className="nb-toc-intro">
        Poems and small observations written at the oak desk—in Persian, German, and English.
      </p>

      <div
        ref={tocScrollRef}
        className="nb-scroll"
        onWheel={stopRoomWheel}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <ol className="nb-toc-list">
          {visibleEntries.map((entry, idx) => {
            const isActive = entry.id === activeEntry?.id;
            return (
              <li key={entry.id} className="nb-toc-item">
                <button
                  type="button"
                  className={`nb-toc-btn ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    navigateToIndex(idx);
                    if (isMobile) setMobileShowToc(false);
                  }}
                >
                  <span className="nb-toc-meta">
                    <span>{formatEntryDateLabel(entry)}</span>
                    <span className={`nb-toc-lang ${entry.lang === 'fa' ? 'is-fa' : ''}`}>
                      {languageBadgeLabel(entry.lang)}
                    </span>
                  </span>
                  <span
                    className="nb-toc-title"
                    lang={entry.lang}
                    dir={entry.lang === 'fa' ? 'rtl' : 'ltr'}
                  >
                    {entry.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="nb-toc-footer">
        <span>Oldest → Newest</span>
        <span>← / → keys to turn</span>
      </div>
    </aside>
  );

  const renderReadingPage = () => (
    <article
      className="nb-page nb-page-right"
      aria-label={activeEntry ? activeEntry.title : 'Reading page'}
      onTouchStart={isMobile ? handleTouchStart : undefined}
      onTouchEnd={isMobile ? handleTouchEnd : undefined}
    >
      {activeEntry ? (
        <>
          <header className="nb-reading-header" dir={isRtl ? 'rtl' : 'ltr'} lang={activeEntry.lang}>
            <span>{activeEntry.location || 'Frankfurt am Main'}</span>
            <span>
              {activeEntry.persianDate ? (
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
                formatEntryDateLabel(activeEntry)
              ) : activeEntry.order !== undefined ? (
                <bdi dir="ltr">#{String(activeEntry.order).padStart(2, '0')}</bdi>
              ) : null}
            </span>
          </header>

          <div
            ref={readingScrollRef}
            className="nb-scroll nb-reading-body"
            dir={isRtl ? 'rtl' : 'ltr'}
            lang={activeEntry.lang}
            onWheel={stopRoomWheel}
            onTouchMove={(e) => e.stopPropagation()}
          >
            <h3 className="nb-entry-title" lang={activeEntry.lang}>
              {activeEntry.title}
            </h3>

            {activeEntry.illustrationUrl && (
              <figure className="nb-entry-illustration">
                <img
                  src={activeEntry.illustrationUrl}
                  alt={activeEntry.illustrationAlt || activeEntry.title}
                />
                {activeEntry.illustrationAlt && <figcaption>{activeEntry.illustrationAlt}</figcaption>}
              </figure>
            )}

            <div
              className={`nb-prose ${activeEntry.kind === 'poem' ? 'is-poem' : ''}`}
              lang={activeEntry.lang}
            >
              {activeEntry.blocks.map((block, idx) =>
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
              aria-label="Previous older entry"
            >
              <ChevronLeft size={15} />
              <span>Older</span>
            </button>

            <span className="nb-page-num">
              Page {safeIndex + 1} / {visibleEntries.length}
            </span>

            <button
              type="button"
              className="nb-nav-btn"
              disabled={!hasNext}
              onClick={() => stepBy(1)}
              aria-label="Next newer entry"
            >
              <span>Newer</span>
              <ChevronRight size={15} />
            </button>
          </footer>

          {/* Interactive outer page corners (Step 01: lift corner to turn page!) */}
          <button
            type="button"
            className="nb-corner-hit is-prev"
            disabled={!hasPrev}
            onClick={() => stepBy(-1)}
            aria-label="Turn back to previous older page"
            title="Turn back (older)"
          >
            <span className="nb-corner-curl" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="nb-corner-hit is-next"
            disabled={!hasNext}
            onClick={() => stepBy(1)}
            aria-label="Turn forward to next newer page"
            title="Turn forward (newer)"
          >
            <span className="nb-corner-curl" aria-hidden="true" />
          </button>
        </>
      ) : (
        <div className="nb-scroll nb-reading-body">
          <p className="nb-prose">No published entries in this language yet.</p>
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
      {/* Separate "Set down" button outside the notebook pages */}
      <div className="nb-setdown-bar">
        <button
          type="button"
          className="nb-setdown-btn"
          onClick={onSetDown}
          aria-label="Set down notebook"
        >
          <X size={15} />
          <span>Set down</span>
        </button>
      </div>

      {/* Physical open notebook spread (2 facing pages on desktop, 1 readable page on mobile) */}
      <div
        ref={spreadRef}
        className={`nb-spread-anchor ${isMobile ? 'is-mobile' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Physical paper bookmark tabs along the top edge */}
        <div className="nb-bookmarks" role="tablist" aria-label="Notebook languages and contents">
          {isMobile && (
            <button
              type="button"
              className={`nb-bookmark-tab ${mobileShowToc ? 'is-active' : ''}`}
              onClick={() => setMobileShowToc((v) => !v)}
              aria-pressed={mobileShowToc}
            >
              <BookOpen size={12} style={{ marginRight: 5 }} />
              {mobileShowToc ? 'Back to page' : 'Contents'}
            </button>
          )}
          {LANG_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`nb-bookmark-tab tab-${tab.id} ${filter === tab.id ? 'is-active' : ''} ${tab.isFa ? 'is-fa' : ''}`}
              onClick={() => handleSelectLanguage(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="nb-book-surface">
          {isMobile ? (
            mobileShowToc ? renderTocPage() : renderReadingPage()
          ) : (
            <>
              {renderTocPage()}
              <div className="nb-spine-shadow" aria-hidden="true" />
              <div className="nb-olive-ribbon" aria-hidden="true" />
              {renderReadingPage()}
            </>
          )}
          {renderCurvedTurnOverlay()}
        </div>
      </div>
    </div>
  );
};
