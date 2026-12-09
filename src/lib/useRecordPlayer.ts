/// <reference types="youtube" />
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { readPosition, savePosition } from './soundtrackStorage';

let loading: Promise<void> | undefined;

function loadPlayer(): Promise<void> {
  if (typeof YT !== 'undefined' && YT.Player) return Promise.resolve();
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      const previous = window.onYouTubeIframeAPIReady;
      const fail = () => {
        clearTimeout(timeout);
        window.onYouTubeIframeAPIReady = previous;
        script.remove();
        reject(Error('YouTube player unavailable'));
      };
      const timeout = window.setTimeout(fail, 12000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        window.onYouTubeIframeAPIReady = previous;
        resolve();
        previous?.();
      };
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = fail;
      document.head.appendChild(script);
    }).catch(error => {
      loading = undefined;
      throw error;
    });
  }
  return loading;
}

interface Options {
  selectionId: string;
  videoId?: string;
  playlistId?: string;
  enabled: boolean;
  autoPlay: boolean;
  volume: number;
  onPlaying: (playing: boolean) => void;
  onEnded: () => void;
  onRecord: (record: YT.VideoData | undefined) => void;
  onVolume: (volume: number) => void;
}

export function useRecordPlayer(options: Options) {
  const { selectionId, videoId, playlistId, enabled } = options;
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YT.Player | null>(null);
  const requestPlay = useRef<(() => void) | null>(null);
  const latest = useRef(options);
  const [message, setMessage] = useState('');
  const [record, setRecord] = useState<YT.VideoData>();
  const [ready, setReady] = useState(false);
  const [buffering, setBuffering] = useState(false);

  useLayoutEffect(() => { latest.current = options; });
  useEffect(() => {
    player.current?.setVolume?.(Math.round(options.volume * 100));
  }, [options.volume]);

  // YouTube events have no request ID. Each selection owns a single iframe so
  // late events from a destroyed iframe cannot update the new selection.
  useLayoutEffect(() => {
    setReady(false);
    setBuffering(false);
    setMessage('');
    setRecord(undefined);
    if (!enabled || (!videoId && !playlistId) || !mount.current) return;

    const target = document.createElement('div');
    mount.current.replaceChildren(target);
    const autoPlay = latest.current.autoPlay;
    const positionKey = videoId ?? `playlist:${playlistId}`;
    let disposed = false;
    let hasProgress = false;
    let ended = false;
    let stall = 0;
    let startPlayback = 0;
    let lastVolume = Math.round(latest.current.volume * 100);
    const save = () => {
      const current = player.current;
      if (ended || !hasProgress || !current?.getCurrentTime) return;
      savePosition(positionKey, current.getCurrentTime());
      if (!videoId && current.getPlaylistIndex) {
        savePosition(`${positionKey}:index`, Math.max(0, current.getPlaylistIndex()));
      }
    };
    const fail = (status: string) => {
      clearTimeout(stall);
      clearTimeout(startPlayback);
      setBuffering(false);
      latest.current.onPlaying(false);
      setMessage(status);
    };
    const tryPlay = (command: () => void) => {
      clearTimeout(startPlayback);
      startPlayback = window.setTimeout(() => {
        if (!disposed) fail('Press Play inside the monitor to start audio.');
      }, 5000);
      command();
    };
    requestPlay.current = () => {
      const current = player.current;
      if (current) tryPlay(() => current.playVideo());
    };
    const startTimeout = window.setTimeout(() => {
      if (!disposed) fail('The monitor could not connect. Open this recording in YouTube Music.');
    }, 15000);

    loadPlayer().then(() => {
      if (disposed) return;
      const startSeconds = Math.floor(readPosition(positionKey));
      player.current = new YT.Player(target, {
        width: '100%',
        height: '100%',
        videoId: videoId || 'videoseries',
        playerVars: {
          origin: location.origin, playsinline: 1, controls: 1, rel: 0,
          ...(playlistId && !videoId ? { list: playlistId, listType: 'playlist' } : {}),
          start: startSeconds,
        },
        events: {
          onReady: ({ target: current }) => {
            if (disposed) return;
            clearTimeout(startTimeout);
            setMessage('');
            setReady(true);
            lastVolume = Math.round(latest.current.volume * 100);
            current.setVolume(lastVolume);
            if (!videoId && playlistId && (startSeconds || readPosition(`${positionKey}:index`))) {
              const selection: YT.IPlaylistSettings = {
                list: playlistId, listType: 'playlist', index: readPosition(`${positionKey}:index`), startSeconds,
              };
              if (autoPlay) tryPlay(() => current.loadPlaylist(selection));
              else current.cuePlaylist(selection);
            } else if (autoPlay) requestPlay.current?.();
          },
          onStateChange: ({ target: current, data }) => {
            if (disposed) return;
            clearTimeout(stall);
            const playing = data === YT.PlayerState.PLAYING;
            latest.current.onPlaying(playing);
            const isBuffering = data === YT.PlayerState.BUFFERING;
            setBuffering(isBuffering);
            if (isBuffering || playing || data === YT.PlayerState.PAUSED || data === YT.PlayerState.ENDED) {
              clearTimeout(startPlayback);
            }
            if (isBuffering) {
              setMessage('Cueing record…');
              stall = window.setTimeout(() => fail('Playback stalled. Try Play again or open YouTube Music.'), 15000);
            } else if (playing) {
              hasProgress = true;
              ended = false;
              setMessage('');
              if (!videoId) {
                const info = current.getVideoData?.();
                setRecord(info);
                latest.current.onRecord(info);
              }
            } else if (data === YT.PlayerState.PAUSED) {
              setMessage('');
              save();
            } else if (data === YT.PlayerState.ENDED) {
              setMessage('');
              ended = true;
              savePosition(positionKey, 0);
              if (videoId) latest.current.onEnded();
            }
          },
          onAutoplayBlocked: () => {
            if (!disposed) fail('Press Play inside the monitor to start audio.');
          },
          onError: ({ data }) => {
            if (disposed) return;
            clearTimeout(startTimeout);
            fail([100, 101, 150].includes(data)
              ? 'This recording is unavailable in the monitor. Open it in YouTube Music.'
              : 'YouTube could not play this recording. Try again or open YouTube Music.');
          },
        },
      });
    }).catch(() => {
      clearTimeout(startTimeout);
      if (!disposed) fail('YouTube could not load. Open this recording in YouTube Music.');
    });

    const checkpoint = window.setInterval(() => {
      save();
      const nativeVolume = player.current?.getVolume?.();
      const requested = Math.round(latest.current.volume * 100);
      if (typeof nativeVolume === 'number' && nativeVolume !== lastVolume && nativeVolume !== requested) {
        latest.current.onVolume(nativeVolume / 100);
      }
      lastVolume = typeof nativeVolume === 'number' ? nativeVolume : requested;
    }, 1000);
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', save);
    return () => {
      disposed = true;
      save();
      clearTimeout(startTimeout);
      clearTimeout(stall);
      clearInterval(checkpoint);
      clearTimeout(startPlayback);
      requestPlay.current = null;
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', save);
      player.current?.destroy();
      player.current = null;
      latest.current.onPlaying(false);
    };
  }, [selectionId, videoId, playlistId, enabled]);

  function toggle() {
    const current = player.current;
    if (!ready || !current) return;
    if ([YT.PlayerState.PLAYING, YT.PlayerState.BUFFERING].includes(current.getPlayerState())) {
      current.pauseVideo();
    } else {
      requestPlay.current?.();
    }
  }

  return {
    mount, message, record, ready, buffering, toggle,
    pause: () => player.current?.pauseVideo?.(),
    next: () => player.current?.nextVideo?.(),
  };
}

declare global {
  interface Window { onYouTubeIframeAPIReady?: () => void; }
}
