import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Plus, Search, Trash2, X } from 'lucide-react';
import { studioClient } from '../memories/backend';
import {
  formatEntryDateLabel,
  JOURNAL_UPDATED_EVENT,
  parseJournalBody,
  rowToJournalEntry,
  sortJournalChronologically,
  type JournalEntry,
  type JournalEntryRow,
  type JournalKind,
  type JournalLang,
} from './types';

const client = studioClient;

const errorText = (error: unknown) =>
  typeof error === 'object' && error && 'message' in error ? String(error.message) : 'Something went wrong.';

interface JournalFormFields {
  title: string;
  body: string;
  lang: JournalLang;
  kind: JournalKind;
  written_date: string;
  persian_date: string;
  location: string;
  illustration_url: string;
  illustration_alt: string;
  published: boolean;
}

const emptyFields = (): JournalFormFields => ({
  title: '',
  body: '',
  lang: 'en',
  kind: 'thought',
  written_date: new Date().toISOString().slice(0, 10),
  persian_date: '',
  location: 'Frankfurt am Main',
  illustration_url: '',
  illustration_alt: '',
  published: false,
});

interface JournalStudioPanelProps {
  onCountChange?: (counts: { published: number; drafts: number }) => void;
  externalCreateSignal?: number;
}

export function JournalStudioPanel({ onCountChange, externalCreateSignal }: JournalStudioPanelProps) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | JournalLang>('all');
  const [editor, setEditor] = useState<string | 'new' | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const [problem, setProblem] = useState('');

  async function loadEntries() {
    if (!client) return;
    const { data, error } = await client
      .from('journal_entries')
      .select('*')
      .order('written_date', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    const mapped = sortJournalChronologically(((data ?? []) as JournalEntryRow[]).map(rowToJournalEntry));
    setEntries(mapped);
    onCountChange?.({
      published: mapped.filter((e) => e.published).length,
      drafts: mapped.filter((e) => !e.published).length,
    });
  }

  useEffect(() => {
    void loadEntries().catch((error) => setProblem(errorText(error)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (externalCreateSignal && externalCreateSignal > 0) {
      setEditor('new');
    }
  }, [externalCreateSignal]);

  const apply = async (label: string, operation: () => Promise<void>) => {
    setPending(true);
    setProblem('');
    setNotice('');
    try {
      await operation();
      setNotice(label);
      window.dispatchEvent(new Event(JOURNAL_UPDATED_EVENT));
      return true;
    } catch (error) {
      setProblem(errorText(error));
      return false;
    } finally {
      setPending(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (langFilter !== 'all' && entry.lang !== langFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.body.toLowerCase().includes(q) ||
        (entry.location ?? '').toLowerCase().includes(q)
      );
    });
  }, [entries, langFilter, query]);

  const current = entries.find((e) => e.id === editor);

  return (
    <section className="studio-library">
      {notice && <p role="status" className="studio-notice">{notice}</p>}
      {problem && <p role="alert" className="studio-error">{problem}</p>}

      <div className="studio-heading" style={{ marginBottom: 16 }}>
        <div>
          <h3>Pages &amp; Fragments</h3>
          <p className="studio-empty" style={{ margin: '4px 0 0' }}>
            {entries.filter((e) => e.published).length} published · {entries.filter((e) => !e.published).length} private drafts (oldest → newest)
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            aria-label="Filter journal language"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as 'all' | JournalLang)}
            style={{ width: 'auto' }}
          >
            <option value="all">All languages</option>
            <option value="fa">فارسی (Persian)</option>
            <option value="de">Deutsch</option>
            <option value="en">English</option>
          </select>
          <label className="studio-search">
            <Search size={16} />
            <input
              aria-label="Search journal entries"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles or lines"
            />
          </label>
          <button type="button" className="studio-primary" onClick={() => setEditor('new')}>
            <Plus size={18} /> New entry
          </button>
        </div>
      </div>

      {filtered.length ? (
        <div className="studio-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
          {filtered.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className="studio-memory"
              onClick={() => setEditor(entry.id)}
              style={{ padding: 14, gap: 6 }}
            >
              <span style={{ font: '10px ui-monospace, monospace', textTransform: 'uppercase', letterSpacing: '.1em', color: 'var(--muted)' }}>
                {entry.lang.toUpperCase()} · {entry.kind} · {entry.published ? 'Published' : 'Draft'}
              </span>
              <strong dir={entry.lang === 'fa' ? 'rtl' : 'ltr'} lang={entry.lang} style={{ width: '100%' }}>
                {entry.title}
              </strong>
              <span>{formatEntryDateLabel(entry)}{entry.location ? ` · ${entry.location}` : ''}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="studio-empty">
          {query || langFilter !== 'all'
            ? 'No journal entries match this filter.'
            : 'No entries in the database yet. Create an entry to publish into the desk notebook.'}
        </p>
      )}

      {editor && (editor === 'new' || current) && (
        <JournalEntryEditor
          key={editor}
          entry={current}
          pending={pending}
          error={problem}
          close={() => setEditor(null)}
          save={async (fields) =>
            apply(current ? 'Journal entry saved.' : 'Journal entry created.', async () => {
              const payload = {
                title: fields.title.trim(),
                body: fields.body,
                lang: fields.lang,
                kind: fields.kind,
                written_date: fields.written_date,
                persian_date: fields.persian_date.trim(),
                location: fields.location.trim(),
                illustration_url: fields.illustration_url.trim(),
                illustration_alt: fields.illustration_alt.trim(),
                published: fields.published,
              };
              if (current) {
                const { error } = await client!.from('journal_entries').update(payload).eq('id', current.id);
                if (error) throw error;
              } else {
                const { error } = await client!.from('journal_entries').insert(payload);
                if (error) throw error;
              }
              setEditor(null);
              await loadEntries();
            })
          }
          remove={
            current
              ? async () =>
                  apply('Journal entry deleted.', async () => {
                    const { error } = await client!.from('journal_entries').delete().eq('id', current.id);
                    if (error) throw error;
                    setEditor(null);
                    await loadEntries();
                  })
              : undefined
          }
        />
      )}
    </section>
  );
}

function JournalEntryEditor({
  entry,
  pending,
  error,
  close,
  save,
  remove,
}: {
  entry?: JournalEntry;
  pending: boolean;
  error: string;
  close: () => void;
  save: (fields: JournalFormFields) => Promise<boolean>;
  remove?: () => Promise<boolean>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [fields, setFields] = useState<JournalFormFields>(() =>
    entry
      ? {
          title: entry.title,
          body: entry.body,
          lang: entry.lang,
          kind: entry.kind,
          written_date: entry.writtenDate,
          persian_date: entry.persianDate ?? '',
          location: entry.location ?? '',
          illustration_url: entry.illustrationUrl ?? '',
          illustration_alt: entry.illustrationAlt ?? '',
          published: entry.published,
        }
      : emptyFields()
  );
  const [showPreview, setShowPreview] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const isRtl = fields.lang === 'fa';
  const previewBlocks = useMemo(() => parseJournalBody(fields.body), [fields.body]);

  return (
    <dialog
      ref={dialog}
      className="studio-editor"
      style={{ width: 'min(980px, calc(100% - 24px))' }}
      aria-labelledby="journal-editor-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) close();
      }}
    >
      <header className="studio-heading">
        <h3 id="journal-editor-title">{entry ? 'Edit journal entry' : 'New journal entry'}</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setShowPreview((v) => !v)}>
            {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
            {showPreview ? 'Hide preview' : 'Preview page'}
          </button>
          <button type="button" aria-label="Close editor" disabled={pending} onClick={close}>
            <X size={20} />
          </button>
        </div>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save(fields);
        }}
      >
        <div className="studio-editor-grid" style={{ gridTemplateColumns: showPreview ? '1.1fr 0.95fr' : '1fr' }}>
          <div>
            <label>
              Title
              <input
                required
                maxLength={180}
                dir={isRtl ? 'rtl' : 'ltr'}
                lang={fields.lang}
                value={fields.title}
                onChange={(e) => setFields({ ...fields, title: e.target.value })}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label>
                Language
                <select
                  value={fields.lang}
                  onChange={(e) => setFields({ ...fields, lang: e.target.value as JournalLang })}
                >
                  <option value="fa">فارسی (Persian · RTL)</option>
                  <option value="de">Deutsch (German)</option>
                  <option value="en">English</option>
                </select>
              </label>

              <label>
                Type
                <select
                  value={fields.kind}
                  onChange={(e) => setFields({ ...fields, kind: e.target.value as JournalKind })}
                >
                  <option value="thought">Personal thought</option>
                  <option value="poem">Poem</option>
                  <option value="entry">Journal entry</option>
                </select>
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label>
                Original writing date
                <input
                  type="date"
                  required
                  value={fields.written_date}
                  onChange={(e) => setFields({ ...fields, written_date: e.target.value })}
                />
              </label>

              <label>
                Persian calendar date (optional)
                <input
                  maxLength={80}
                  dir="rtl"
                  placeholder="مثلاً ۱۵ آذر ۱۴۰۵"
                  value={fields.persian_date}
                  onChange={(e) => setFields({ ...fields, persian_date: e.target.value })}
                />
              </label>
            </div>

            <label>
              Location (optional)
              <input
                maxLength={150}
                dir={isRtl ? 'rtl' : 'ltr'}
                value={fields.location}
                onChange={(e) => setFields({ ...fields, location: e.target.value })}
              />
            </label>

            <label>
              Text (paragraphs separated by blank lines; single line breaks preserved for poetry; Persian hemistichs via <code>::beyt::</code> + <code>first | second</code>)
              <textarea
                rows={10}
                required
                maxLength={24000}
                dir={isRtl ? 'rtl' : 'ltr'}
                lang={fields.lang}
                value={fields.body}
                onChange={(e) => setFields({ ...fields, body: e.target.value })}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label>
                Illustration URL (optional)
                <input
                  maxLength={1000}
                  placeholder="https://…"
                  value={fields.illustration_url}
                  onChange={(e) => setFields({ ...fields, illustration_url: e.target.value })}
                />
              </label>
              <label>
                Illustration caption / alt (optional)
                <input
                  maxLength={300}
                  value={fields.illustration_alt}
                  onChange={(e) => setFields({ ...fields, illustration_alt: e.target.value })}
                />
              </label>
            </div>

            <label className="studio-check">
              <input
                type="checkbox"
                checked={fields.published}
                onChange={(e) => setFields({ ...fields, published: e.target.checked })}
              />
              Published in Amir’s notebook (unchecked stays a private draft)
            </label>
          </div>

          {showPreview && (
            <aside
              style={{
                background: '#FAF2E1',
                border: '1px solid #D8C9AE',
                borderRadius: 6,
                padding: '22px 24px',
                color: '#2A221C',
                maxHeight: '64dvh',
                overflow: 'auto',
              }}
              dir={isRtl ? 'rtl' : 'ltr'}
              lang={fields.lang}
            >
              <p
                style={{
                  font: '11px ui-monospace, monospace',
                  letterSpacing: '0.08em',
                  color: '#7B6958',
                  margin: '0 0 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>{fields.location || 'Frankfurt am Main'}</span>
                <span>
                  {formatEntryDateLabel({
                    writtenDate: fields.written_date,
                    persianDate: fields.persian_date || undefined,
                    lang: fields.lang,
                  })}
                </span>
              </p>
              <h4
                style={{
                  fontFamily: isRtl ? 'Amiri, Vazirmatn, serif' : 'Newsreader, Georgia, serif',
                  fontSize: 24,
                  marginBottom: 16,
                  lineHeight: isRtl ? 1.5 : 1.25,
                }}
              >
                {fields.title || 'Untitled page'}
              </h4>
              {fields.illustration_url && (
                <figure style={{ margin: '0 0 16px' }}>
                  <img
                    src={fields.illustration_url}
                    alt={fields.illustration_alt || fields.title}
                    style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 4, display: 'block' }}
                  />
                </figure>
              )}
              <div
                style={{
                  fontFamily: isRtl ? 'Amiri, Vazirmatn, serif' : 'Newsreader, Georgia, serif',
                  fontSize: isRtl ? 18 : 16,
                  lineHeight: isRtl ? 2.05 : 1.75,
                  whiteSpace: 'pre-line',
                }}
              >
                {previewBlocks.length ? (
                  previewBlocks.map((block, idx) =>
                    block.type === 'beyt' ? (
                      <div
                        key={idx}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr auto 1fr',
                          gap: 10,
                          alignItems: 'center',
                          margin: '10px 0',
                          textAlign: 'center',
                        }}
                      >
                        <span>{block.text}</span>
                        <span style={{ opacity: 0.45 }}>✦</span>
                        <span>{block.secondHalf}</span>
                      </div>
                    ) : (
                      <p key={idx} style={{ margin: '0 0 14px' }}>
                        {block.text}
                      </p>
                    )
                  )
                ) : (
                  <p style={{ opacity: 0.45 }}>Start writing to preview how this page sits on warm ivory paper…</p>
                )}
              </div>
            </aside>
          )}
        </div>

        {error && <p role="alert" className="studio-error">{error}</p>}

        <div className="studio-actions">
          <button className="studio-primary" type="submit" disabled={pending}>
            {pending ? 'Saving…' : fields.published ? 'Save & publish' : 'Save draft'}
          </button>
          {remove && !confirmDelete && (
            <button
              type="button"
              className="studio-danger"
              disabled={pending}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={15} /> Delete entry
            </button>
          )}
          {remove && confirmDelete && (
            <>
              <span role="alert">Permanently delete this entry?</span>
              <button type="button" disabled={pending} onClick={() => setConfirmDelete(false)}>
                Keep entry
              </button>
              <button type="button" className="studio-danger" disabled={pending} onClick={() => void remove()}>
                Confirm delete
              </button>
            </>
          )}
        </div>
      </form>
    </dialog>
  );
}
