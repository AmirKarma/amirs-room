import { useEffect, useState } from 'react';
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
  paypalMe: string | null;
  page: number;
  pages: number;
  select: (id: string | null) => void;
  changePage: (page: number) => void;
  toggleLetter: () => void;
};

export function CabinetShelf({ entries, points, selected, letterPoint, letterOpen, paypalMe, page, pages, select, changePage, toggleLetter }: ShelfProps) {
  return <section aria-label="Cabinet memories">
    {letterPoint && <button className="gift-letter-button" type="button" style={{ left: letterPoint.x, top: letterPoint.y }}
      aria-expanded={letterOpen} aria-controls="gift-cabinet-letter" onClick={toggleLetter}>Read the letter</button>}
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
    {letterOpen && <aside id="gift-cabinet-letter" className="gift-object-tag gift-letter" aria-labelledby="gift-letter-title">
      <button type="button" className="gift-tag-close" onClick={toggleLetter} aria-label="Fold the letter">×</button>
      <h2 id="gift-letter-title">Little Things from You</h2>
      <p>This room grows with the people who visit it. If you'd like, you can contribute a little and suggest something for me to add to my room — both here and in real life.</p>
      <p className="gift-letter-ideas">A candle, a little plant, a movie poster, a book, something for Zuckerwatte, coffee, dinner, or something entirely unexpected.</p>
      <p>Choose your own amount on PayPal and add what the gift is for in the payment note, where available.</p>
      <small>Gifts are voluntary. You receive nothing in return, and I may choose whether to buy or display a suggested object.</small>
      {paypalMe && <a className="gift-letter-link" href={paypalMe} target="_blank" rel="noopener noreferrer">Send a gift with PayPal <span aria-hidden="true">↗</span></a>}
    </aside>}
  </section>;
}
