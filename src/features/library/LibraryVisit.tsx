import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { StepBackButton } from '../../components/ui/RoomControls';
import { useModalFocusTrap } from '../../lib/modalFocusTrap';
import { LIBRARY_CATEGORIES, type LibraryCategory, type LibrarySettings, widgetSource } from './librarySettings';

function widgetDocument(source: URL) {
  const widgetId = source.searchParams.get('widget_id')!;
  const shelf = source.searchParams.get('shelf')!;
  const member = source.pathname.split('/').at(-1)!.split('.')[0];
  const src = source.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://www.goodreads.com; style-src 'unsafe-inline'; img-src https:; base-uri 'none'; form-action 'none'">
  <style>
    *{box-sizing:border-box} body{margin:0;color:#292b20;font:14px/1.45 system-ui,sans-serif}
    a{color:#344632;text-decoration-color:#8a936f;text-underline-offset:.2em}
    a:focus-visible{outline:2px solid #536a45;outline-offset:3px}
    .gr_custom_header_${widgetId}{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0}
    .gr_custom_each_container_${widgetId}{display:grid;grid-template-columns:clamp(52px,17vw,64px) minmax(0,1fr);grid-template-areas:"cover title" "cover author" "cover rating" "cover review";grid-template-rows:auto auto auto 1fr;gap:.22rem .75rem;align-items:start;padding:.8rem 0;border-bottom:1px solid #cfc2a5;overflow-wrap:anywhere}
    .gr_custom_book_container_${widgetId}{grid-area:cover;margin:0;min-width:0}
    .gr_custom_book_container_${widgetId} img{display:block;width:100%;height:auto;border-radius:2px 4px 4px 2px;box-shadow:2px 4px 8px #3e30173f}
    .gr_custom_title_${widgetId}{grid-area:title;font:600 1.15rem/1.2 Georgia,serif}
    .gr_custom_author_${widgetId}{grid-area:author;color:#615941}
    .gr_custom_review_${widgetId}{grid-area:review;margin-top:.2rem}
    .gr_custom_rating_${widgetId}{grid-area:rating}
    center{margin-top:.7rem}center img{max-width:100%}
  </style></head><body>
  <div id="gr_custom_widget_${widgetId}"></div>
  <script>
    const host = document.getElementById('gr_custom_widget_${widgetId}');
    function report(status) {
      host.querySelectorAll('a[href]').forEach(link => {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      });
      host.querySelectorAll('.gr_custom_title_${widgetId} a, .gr_custom_author_${widgetId} a, .gr_custom_review_${widgetId}').forEach(text => {
        if (!text.hasAttribute('dir')) text.setAttribute('dir', 'auto');
      });
      host.querySelectorAll('.gr_custom_book_container_${widgetId} img').forEach(image => {
        image.loading = 'lazy';
        image.decoding = 'async';
      });
      parent.postMessage({ type: 'room-goodreads-widget', status, height: document.body.scrollHeight }, '*');
    }
    let status = 'loading';
    window.widgetFinished = function (loaded) {
      const link = host.querySelector('.gr_custom_header_${widgetId} a[href]');
      const destination = link ? new URL(link.href, 'https://www.goodreads.com') : null;
      const matches = destination && destination.origin === 'https://www.goodreads.com'
        && destination.pathname.match(/^\\/review\\/list\\/(\\d+)(?:-|$)/)?.[1] === ${JSON.stringify(member)}
        && destination.searchParams.get('shelf') === ${JSON.stringify(shelf)};
      status = loaded && matches
        ? (host.querySelector('.gr_custom_each_container_${widgetId}') ? 'ready' : 'empty') : 'error';
      report(status);
    };
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !event.repeat) parent.postMessage({ type: 'room-goodreads-back' }, '*');
    });
    new ResizeObserver(() => report(status)).observe(document.body);
  </script>
  <script referrerpolicy="no-referrer" src="${src}" onload="widgetFinished(true)" onerror="widgetFinished(false)"></script>
  </body></html>`;
}

function GoodreadsWidget({ source, category, back }: { source: URL; category: LibraryCategory; back: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState('loading');
  const [height, setHeight] = useState(110);
  useEffect(() => {
    const timer = window.setTimeout(() => setStatus(current => current === 'loading' ? 'error' : current), 10000);
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== 'null') return;
      if (event.data?.type === 'room-goodreads-back') { back(); return; }
      if (event.data?.type !== 'room-goodreads-widget') return;
      const { status, height } = event.data;
      if (['ready', 'empty', 'error'].includes(status)) setStatus(status);
      if (Number.isFinite(height)) setHeight(Math.max(80, Math.min(6400, Math.ceil(height))));
    }
    window.addEventListener('message', receive);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('message', receive);
    };
  }, [back]);
  return <>
    {status === 'loading' && <p role="status">Opening the Goodreads shelf…</p>}
    {status === 'empty' && <p>No public entries are listed on this shelf.</p>}
    {status === 'error' && <p role="status">Goodreads couldn’t show this shelf. You can still visit the profile.</p>}
    <iframe ref={frame} title={`Goodreads · ${LIBRARY_CATEGORIES[category]}`}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer"
      srcDoc={widgetDocument(source)} tabIndex={status === 'ready' ? 0 : -1}
      aria-hidden={status !== 'ready'} className={status === 'ready' ? 'library-widget' : 'library-widget is-pending'}
      style={{ height }} />
  </>;
}

export default function LibraryVisit({ settings, back }: { settings: LibrarySettings; back: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(settings.categories[0]);
  const [loadedCategories, setLoadedCategories] = useState<LibraryCategory[]>(() =>
    settings.categories[0] ? [settings.categories[0]] : [],
  );
  useModalFocusTrap(panel, true, false);
  const selectCategory = (category: LibraryCategory) => {
    setSelected(category);
    setLoadedCategories((prev) => (prev.includes(category) ? prev : [...prev, category]));
  };
  const activeSource = selected && widgetSource(settings, selected);
  return <div ref={panel} className="library-visit" role="dialog" aria-modal="true" aria-labelledby="room-library-title">
    <StepBackButton onClick={back} />
    <section className={activeSource ? 'library-card has-shelves' : 'library-card'}>
      <header className="library-masthead">
        <div className="library-heading">
          <BookOpen size={22} aria-hidden="true" />
          <h2 id="room-library-title">My Library</h2>
        </div>
        <a className="library-profile" href={settings.profile_url} target="_blank" rel="noopener noreferrer"
          aria-label="View my Goodreads profile">
          <span className="library-profile-full">View my Goodreads profile</span>
          <span className="library-profile-short">Goodreads profile</span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </a>
      </header>
      {activeSource && <>
        <nav className="library-categories" aria-label="Reading categories">
          {settings.categories.map(category => <button key={category} type="button" aria-pressed={selected === category}
            onClick={() => selectCategory(category)}>{LIBRARY_CATEGORIES[category]}</button>)}
        </nav>
        {loadedCategories.map((category) => {
          const shelfSource = widgetSource(settings, category);
          if (!shelfSource) return null;
          return (
            <div className="library-books" key={shelfSource.href} hidden={selected !== category}>
              <GoodreadsWidget source={shelfSource} category={category} back={back} />
            </div>
          );
        })}
      </>}
    </section>
  </div>;
}
