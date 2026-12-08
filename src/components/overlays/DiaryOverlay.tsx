import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { type DiaryEntry, type DiaryLang, loadDiaryEntries } from '../../lib/diaryLoader';

interface DiaryOverlayProps {
  onClose: () => void;
}

const LANG_TABS: { id: 'all' | DiaryLang; label: string; isFa?: boolean }[] = [
  { id: 'all', label: 'All' },
  { id: 'fa', label: 'فارسی', isFa: true },
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'English' },
];

export const DiaryOverlay: React.FC<DiaryOverlayProps> = ({ onClose }) => {
  const allEntries = useMemo(() => loadDiaryEntries(), []);
  const [filter, setFilter] = useState<'all' | DiaryLang>('all');
  const [selectedId, setSelectedId] = useState<string>(allEntries[0]?.id ?? '');

  const visibleEntries = useMemo(
    () => (filter === 'all' ? allEntries : allEntries.filter((e) => e.lang === filter)),
    [allEntries, filter]
  );

  const currentIndex = Math.max(
    0,
    visibleEntries.findIndex((e) => e.id === selectedId)
  );
  const active: DiaryEntry | undefined = visibleEntries[currentIndex] ?? visibleEntries[0];

  const handleSelectFilter = (next: 'all' | DiaryLang) => {
    setFilter(next);
    const list = next === 'all' ? allEntries : allEntries.filter((e) => e.lang === next);
    if (list[0]) setSelectedId(list[0].id);
  };

  const goDelta = (delta: number) => {
    if (visibleEntries.length === 0) return;
    const nextIdx = (currentIndex + delta + visibleEntries.length) % visibleEntries.length;
    setSelectedId(visibleEntries[nextIdx].id);
  };

  const isRtl = active?.lang === 'fa';

  return (
    <div className="artifact-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Amir's Diary — My Thoughts">
      <div className="notebook-shell" onClick={(e) => e.stopPropagation()}>
        {/* Fabric ribbon bookmark language tabs sticking out of the top edge */}
        <div className="notebook-ribbons" role="tablist" aria-label="Diary languages">
          {LANG_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`ribbon-tab ribbon-${tab.id} ${filter === tab.id ? 'is-active' : ''} ${tab.isFa ? 'fa-ui' : ''}`}
              onClick={() => handleSelectFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button type="button" className="artifact-close" onClick={onClose} aria-label="Close diary">
          <X size={18} />
          <span>Set down</span>
        </button>

        {/* Linen hardbound open notebook spread */}
        <div className="notebook-cover">
          <div className={`notebook-spread ${isRtl ? 'spread-rtl' : ''}`}>
            {/* Left page: Index of notes & poems */}
            <aside className="notebook-page notebook-index">
              <div className="page-header-meta">
                <span className="mono-stamp">MY THOUGHTS · NOTEBOOK</span>
                <span className="mono-stamp">{visibleEntries.length} entries</span>
              </div>
              <h2 className="notebook-cover-title">Pages &amp; Fragments</h2>
              <p className="notebook-cover-sub">
                Poems and small observations written at the oak desk—in Persian, German, and English.
              </p>

              <ul className="diary-list">
                {visibleEntries.map((entry) => {
                  const activeItem = entry.id === active?.id;
                  return (
                    <li key={entry.id}>
                      <button
                        type="button"
                        className={`diary-list-item ${activeItem ? 'is-active' : ''}`}
                        onClick={() => setSelectedId(entry.id)}
                      >
                        <span className="diary-item-top">
                          <span className="diary-lang-tag">{entry.lang.toUpperCase()}</span>
                          <span className="diary-date-mini">{entry.persianDate ?? entry.date}</span>
                        </span>
                        <span
                          className="diary-item-title"
                          lang={entry.lang}
                          dir={entry.lang === 'fa' ? 'rtl' : 'ltr'}
                        >
                          {entry.title}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <p className="notebook-footnote">
                Easy to edit: drop any <code>.md</code> file into <code>src/content/diary/</code>.
              </p>
            </aside>

            {/* Center stitched book spine */}
            <div className="notebook-spine" aria-hidden="true" />

            {/* Right page: Active entry with full RTL/LTR paper typesetting */}
            <article
              className="notebook-page notebook-reading"
              lang={active?.lang}
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              {active ? (
                <>
                  <header className="reading-header">
                    <span className="reading-place">{active.place}</span>
                    <span className="reading-date">
                      {active.persianDate ? (
                        <>
                          {active.persianDate} · <bdi dir="ltr">{active.date}</bdi>
                        </>
                      ) : (
                        <bdi dir="ltr">{active.date}</bdi>
                      )}
                    </span>
                  </header>

                  <h3 className={`reading-title ${active.kind === 'poem' ? 'is-poem' : ''}`}>
                    {active.title}
                  </h3>

                  <div className={`diary-prose ${active.kind === 'poem' ? 'is-poem' : ''}`} lang={active.lang}>
                    {active.blocks.map((block, idx) =>
                      block.type === 'beyt' ? (
                        <div key={idx} className="persian-beyt">
                          <span>{block.text}</span>
                          <span className="beyt-sep" aria-hidden="true">
                            ✦
                          </span>
                          <span>{block.secondHalf}</span>
                        </div>
                      ) : (
                        <p key={idx}>{block.text}</p>
                      )
                    )}
                  </div>

                  <footer className="reading-footer" dir="ltr">
                    <button type="button" className="page-turn-btn" onClick={() => goDelta(-1)}>
                      <ChevronLeft size={16} /> Previous page
                    </button>
                    <span className="mono-stamp">
                      {currentIndex + 1} / {visibleEntries.length}
                    </span>
                    <button type="button" className="page-turn-btn" onClick={() => goDelta(1)}>
                      Next page <ChevronRight size={16} />
                    </button>
                  </footer>
                </>
              ) : (
                <p>No entries in this language yet.</p>
              )}
            </article>
          </div>
        </div>
      </div>
    </div>
  );
};
