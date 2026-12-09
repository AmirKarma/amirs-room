import { useEffect, useRef, useState, type RefObject } from 'react';
import { giphyKey, searchTapeGif, type TapePreviewHistory } from '../../lib/giphyTapeSearch';
import { usePageVisible } from '../../lib/motionPrefs';
import { FavoriteTapePreview, type FavoriteTape, type TapeClip } from './FavoriteTapes';

const statusText = {
  loading: 'Finding a GIF…',
  empty: 'No matching GIF',
  'rate-limited': 'GIPHY is rate-limited',
  failed: 'GIF unavailable',
};

export function GiphyTapePreview({ tape, clip, reducedMotion, history }: {
  tape: FavoriteTape;
  clip?: TapeClip;
  reducedMotion: boolean;
  history: RefObject<Map<string, TapePreviewHistory>>;
}) {
  const pageVisible = usePageVisible();
  const searchEnabled = Boolean(giphyKey && !reducedMotion);
  const [result, setResult] = useState<Awaited<ReturnType<typeof searchTapeGif>>>();
  const [loaded, setLoaded] = useState(false);
  const [useGif, setUseGif] = useState(false);
  const [localClipShown, setLocalClipShown] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const gif = result?.status === 'found' ? result.gif : undefined;
  const mp4 = searchEnabled && pageVisible && !useGif ? gif?.mp4 : undefined;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !mp4) return;
    video.src = mp4;
    return () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [mp4]);

  useEffect(() => {
    if (!searchEnabled) return;
    const controller = new AbortController();
    const recent = history.current.get(tape.id);
    let timeout: number | undefined;
    const start = window.setTimeout(() => {
      timeout = window.setTimeout(() => {
        controller.abort();
        setResult({ status: 'failed' });
      }, 5000);

      searchTapeGif(tape, recent, controller.signal).then(result => {
        if (!controller.signal.aborted) setResult(result);
      }).catch(() => {
        if (!controller.signal.aborted) setResult({ status: 'failed' });
      }).finally(() => window.clearTimeout(timeout));
    }, 0);

    return () => {
      controller.abort();
      window.clearTimeout(start);
      window.clearTimeout(timeout);
    };
  }, [history, searchEnabled, tape]);

  useEffect(() => {
    if (!gif || loaded || !pageVisible) return;
    const timer = window.setTimeout(() => {
      if (mp4) setUseGif(true);
      else setResult({ status: 'failed' });
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [gif, loaded, mp4, pageVisible]);

  function showGif(id: string) {
    setLoaded(true);
    const previous = history.current.get(tape.id);
    const recentGiphyIds = [id, ...(previous?.recentGiphyIds ?? []).filter(seen => seen !== id)].slice(0, 16);
    history.current.set(tape.id, { ...previous, recentGiphyIds, lastGiphyId: id });
  }

  function showLocalClip(src: string) {
    setLocalClipShown(true);
    const recentGiphyIds = history.current.get(tape.id)?.recentGiphyIds ?? [];
    history.current.set(tape.id, { recentGiphyIds, lastLocalSrc: src });
  }

  const status = !result || (gif && !loaded) ? 'loading' : result.status;
  return (
    <div className="tv-gif-preview">
      {(!searchEnabled || !gif || !loaded || !pageVisible) &&
        <FavoriteTapePreview tape={tape} onClipShown={showLocalClip}
          clip={reducedMotion || (status === 'loading' && searchEnabled) ? undefined : clip} />}
      {searchEnabled && gif && pageVisible && (
        <div className="tv-gif-media" style={{ visibility: loaded ? undefined : 'hidden' }}>
          {mp4
            ? <video className="tv-gif-picture" ref={videoRef} autoPlay muted loop playsInline
                aria-label={`Animated GIF for ${tape.title}`}
                onPlaying={() => showGif(gif.id)}
                onError={() => { setLoaded(false); setUseGif(true); }} />
            : <img className="tv-gif-picture" src={gif.src} alt={`Animated GIF for ${tape.title}`}
                onLoad={() => showGif(gif.id)}
                onError={() => setResult({ status: 'failed' })} />}
          <div className="tv-gif-credit">
            <img src={`${import.meta.env.BASE_URL}favorite-tapes/powered-by-giphy.png`} alt="Powered by GIPHY" />
            {gif.creditLabel && (gif.creditUrl
              ? <a href={gif.creditUrl} target="_blank" rel="noreferrer">{gif.creditLabel}</a>
              : <span>{gif.creditLabel}</span>)}
          </div>
        </div>
      )}
      {searchEnabled && !localClipShown && status !== 'found' && status !== 'repeat' &&
        <span className="tv-gif-status" role="status">{statusText[status]}</span>}
    </div>
  );
}
