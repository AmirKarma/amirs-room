import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { type PublishedGift } from './catalog';
import { readGiftAsset } from './giftMedia';

export type ShelfPoint = { x: number; y: number };

export function GiftPhoto({ path, name, privateAsset = false }: { path?: string; name: string; privateAsset?: boolean }) {
  const [image, setImage] = useState<{ path: string; url: string }>();
  useEffect(() => {
    if (!path) return;
    let active = true;
    let url = '';
    void readGiftAsset(path, privateAsset).then(blob => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setImage({ path, url });
    }).catch(() => { if (active) setImage(undefined); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [path, privateAsset]);
  return image && image.path === path
    ? <img className="gift-memory-photo" src={image.url} alt={name} />
    : null;
}

export function GiftMemoryTag({ gift, close }: { gift: PublishedGift; close: () => void }) {
  return <aside className="gift-object-tag" aria-label={gift.name}>
    <button type="button" className="gift-tag-close" onClick={close} aria-label="Close gift tag">×</button>
    <h2>{gift.name}</h2>
    <GiftPhoto path={gift.photoPath} name={gift.name} />
    {gift.publicName && <p>From {gift.publicName}</p>}
    {gift.receivedOn && <time dateTime={gift.receivedOn}>{new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(gift.receivedOn))}</time>}
    {gift.story && <p className="gift-memory-story">{gift.story}</p>}
    {gift.message && <blockquote>{gift.message}</blockquote>}
  </aside>;
}

type ShelfProps = {
  entries: PublishedGift[];
  points: ShelfPoint[];
  selected?: PublishedGift;
  letterPoint?: ShelfPoint;
  letterOpen: boolean;
  waiting: boolean;
  highlightLetter: (highlighted: boolean) => void;
  paypalMe: string | null;
  page: number;
  pages: number;
  select: (id: string | null) => void;
  changePage: (page: number) => void;
  toggleLetter: () => void;
};

export function CabinetShelf({ entries, points, selected, letterPoint, letterOpen, waiting, highlightLetter, paypalMe, page, pages, select, changePage, toggleLetter }: ShelfProps) {
  const envelope = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const letterWasOpen = useRef(false);
  useEffect(() => {
    if (letterOpen) close.current?.focus({ preventScroll: true });
    else if (letterWasOpen.current) envelope.current?.focus({ preventScroll: true });
    letterWasOpen.current = letterOpen;
  }, [letterOpen]);

  return <section aria-label="Cabinet memories">
    {waiting && <span className="gift-waiting-copy">Waiting for its first little memory.</span>}
    {letterPoint && <button ref={envelope} className="gift-envelope-hit" type="button" style={{ left: letterPoint.x, top: letterPoint.y }}
      aria-label="Open Amir’s letter" aria-expanded={letterOpen} aria-controls="gift-cabinet-letter"
      onPointerEnter={() => highlightLetter(true)} onPointerLeave={() => highlightLetter(false)}
      onFocus={() => highlightLetter(true)} onBlur={() => highlightLetter(false)} onClick={toggleLetter} />}
    {entries.map((gift, index) => points[index] && <button key={gift.id} type="button" className="gift-shelf-tag"
      style={{ left: points[index].x, top: points[index].y }} aria-pressed={selected?.id === gift.id} onClick={() => select(gift.id)}>
      {gift.name}
    </button>)}
    {pages > 1 && <nav className="gift-cabinet-pages" aria-label="Cabinet shelves">
      <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)}>Previous</button>
      <span>{page + 1} / {pages}</span>
      <button type="button" disabled={page + 1 === pages} onClick={() => changePage(page + 1)}>Next</button>
    </nav>}
    {selected && !letterOpen && <GiftMemoryTag gift={selected} close={() => select(null)} />}
    <aside id="gift-cabinet-letter" className="gift-letter" data-open={letterOpen} inert={!letterOpen}
      aria-labelledby="gift-letter-title" style={letterPoint ? { '--envelope-x': letterPoint.x + 'px', '--envelope-y': letterPoint.y + 'px' } as CSSProperties : undefined}>
      <button ref={close} type="button" className="gift-tag-close" onClick={toggleLetter} aria-label="Fold the letter">×</button>
      <h2 id="gift-letter-title">Little Things from You</h2>
      <p className="gift-letter-intro">A little corner of my room, shaped by you.</p>
      <p>Want to get me a little something?</p>
      <p>A coffee, a book, a candle, a poster — or something entirely unexpected.</p>
      <p>Send a gift through PayPal, choose your own amount and tell me what it's for.</p>
      <p>Some gifts may find their way into my real room, and become part of this little digital world too.</p>
      {paypalMe && <a className="gift-letter-link" href={paypalMe} target="_blank" rel="noopener noreferrer">Send a gift with PayPal</a>}
      <p className="gift-letter-signoff">Thank you for making this room a little more <span>special. ♡</span></p>
      <footer>Gifts are voluntary. Specific purchases and placements are not guaranteed.</footer>
    </aside>
  </section>;
}
