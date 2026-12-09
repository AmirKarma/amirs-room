/// <reference types="youtube" />
import { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from './audioEngine';

let loading: Promise<void> | undefined;

function loadPlayer(): Promise<void> {
  if (typeof YT !== 'undefined' && YT.Player) return Promise.resolve();
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        resolve();
        previous?.();
      };
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => {
        loading = undefined;
        script.remove();
        reject(Error('YouTube player unavailable'));
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

interface UseRecordPlayerOptions {
  videoId?: string;
  playlistId?: string;
  volume: number;
  autoPlayNext?: boolean;
  onPlaying: (playing: boolean) => void;
  onEnded?: () => void;
  positions: Map<string, number>;
}

export function useRecordPlayer({
  videoId,
  playlistId,
  volume,
  autoPlayNext = false,
  onPlaying,
  onEnded,
  positions,
}: UseRecordPlayerOptions) {
  const mount = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YT.Player | null>(null);
  const modeRef = useRef<'video' | 'playlist' | null>(null);
  const activeIdRef = useRef<string | undefined>(undefined);
  const latestVolumeRef = useRef(volume);
  const onPlayingRef = useRef(onPlaying);
  const onEndedRef = useRef(onEnded);
  const autoPlayRef = useRef(autoPlayNext);

  const [message, setMessage] = useState('');
  const [record, setRecord] = useState<YT.VideoData>();
  const [ready, setReady] = useState(false);
  const [buffering, setBuffering] = useState(false);

  onPlayingRef.current = onPlaying;
  onEndedRef.current = onEnded;
  autoPlayRef.current = autoPlayNext;

  useEffect(() => {
    latestVolumeRef.current = volume;
    try {
      playerRef.current?.setVolume?.(Math.round(volume * 100));
    } catch {
      // ignore if player not yet ready
    }
  }, [volume]);

  const targetMode: 'video' | 'playlist' | null = videoId
    ? 'video'
    : playlistId
      ? 'playlist'
      : null;

  const saveCurrentPosition = useCallback(() => {
    const p = playerRef.current;
    const prevId = activeIdRef.current;
    if (!prevId || !p) return;
    try {
      if (typeof p.getCurrentTime === 'function' && typeof p.getPlayerState === 'function') {
        const state = p.getPlayerState();
        positions.set(prevId, state === YT.PlayerState.ENDED ? 0 : p.getCurrentTime());
      }
    } catch {
      // ignore
    }
  }, [positions]);

  // Mount or switch tracks smoothly, reusing the YT.Player instance when staying in single-video mode!
  useEffect(() => {
    if (!targetMode || !mount.current) {
      saveCurrentPosition();
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
      modeRef.current = null;
      activeIdRef.current = undefined;
      setReady(false);
      setBuffering(false);
      setRecord(undefined);
      onPlayingRef.current(false);
      return;
    }

    // Fast path: reuse existing ready YT.Player when switching records in video mode
    if (
      targetMode === 'video' &&
      modeRef.current === 'video' &&
      playerRef.current &&
      ready &&
      videoId
    ) {
      if (activeIdRef.current === videoId) return;
      saveCurrentPosition();
      activeIdRef.current = videoId;
      setRecord(undefined);
      setMessage('');
      const startSeconds = Math.floor(positions.get(videoId) || 0);
      try {
        if (autoPlayRef.current) {
          setBuffering(true);
          setMessage('Cueing record…');
          audioEngine.playNeedleDrop();
          playerRef.current.loadVideoById({ videoId, startSeconds });
        } else {
          setBuffering(false);
          onPlayingRef.current(false);
          playerRef.current.cueVideoById({ videoId, startSeconds });
        }
      } catch {
        setMessage('Press Play inside the monitor to start audio.');
      }
      return;
    }

    // Full mount path (initial load or switching between single-video and playlist-preview mode)
    let active = true;
    saveCurrentPosition();
    try {
      playerRef.current?.destroy();
    } catch {
      // ignore
    }
    playerRef.current = null;

    const target = document.createElement('div');
    mount.current.replaceChildren(target);
    modeRef.current = targetMode;
    activeIdRef.current = videoId;
    setRecord(undefined);
    setReady(false);
    setBuffering(false);
    setMessage('');

    const timeout = window.setTimeout(() => {
      if (active) {
        setMessage('The YouTube monitor is taking a moment. You can also open this track directly in YouTube Music.');
      }
    }, 12000);

    loadPlayer()
      .then(() => {
        if (!active) return;
        const startSeconds = videoId ? Math.floor(positions.get(videoId) || 0) : 0;
        playerRef.current = new YT.Player(target, {
          width: '100%',
          height: '100%',
          videoId: videoId || 'videoseries',
          playerVars: {
            origin: location.origin,
            playsinline: 1,
            controls: 1,
            rel: 0,
            ...(targetMode === 'playlist' && playlistId
              ? { list: playlistId, listType: 'playlist' }
              : {}),
            start: startSeconds,
          },
          events: {
            onReady: (e) => {
              if (!active) return;
              clearTimeout(timeout);
              setMessage('');
              setReady(true);
              try {
                e.target.setVolume(Math.round(latestVolumeRef.current * 100));
              } catch {
                // ignore
              }
            },
            onStateChange: (e) => {
              if (!active) return;
              if (e.data === YT.PlayerState.BUFFERING) {
                setBuffering(true);
                setMessage('Cueing record…');
                return;
              }
              setBuffering(false);
              try {
                setRecord(e.target.getVideoData());
              } catch {
                // ignore
              }
              if (e.data === YT.PlayerState.PLAYING) {
                setMessage('');
                onPlayingRef.current(true);
              } else if (e.data === YT.PlayerState.ENDED) {
                if (activeIdRef.current) positions.set(activeIdRef.current, 0);
                onPlayingRef.current(false);
                onEndedRef.current?.();
              } else {
                onPlayingRef.current(false);
              }
            },
            onAutoplayBlocked: () => {
              if (!active) return;
              setBuffering(false);
              onPlayingRef.current(false);
              setMessage('Press Play inside the monitor to start audio.');
            },
            onError: () => {
              if (!active) return;
              clearTimeout(timeout);
              setBuffering(false);
              onPlayingRef.current(false);
              setMessage('Embedding is restricted for this recording. Open it in YouTube Music.');
            },
          },
        });
      })
      .catch(() => {
        if (active) {
          clearTimeout(timeout);
          setMessage('YouTube could not load. Open this recording in YouTube Music.');
        }
      });

    return () => {
      active = false;
      clearTimeout(timeout);
    };
    // Only re-run full mount when targetMode or playlistId changes; videoId switches hit the fast path above!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetMode, playlistId, videoId]);

  // Guaranteed cleanup on unmount (pauses YouTube playback cleanly & saves resume timestamp)
  useEffect(() => {
    return () => {
      saveCurrentPosition();
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
      modeRef.current = null;
      onPlayingRef.current(false);
    };
  }, [saveCurrentPosition]);

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (!ready || !p) return;
    try {
      if (p.getPlayerState() === YT.PlayerState.PLAYING) {
        p.pauseVideo();
      } else {
        audioEngine.playNeedleDrop();
        p.playVideo();
      }
    } catch {
      setMessage('Press Play inside the monitor to start audio.');
    }
  }, [ready]);

  return { mount, ready, buffering, message, record, toggle };
}

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
  }
}
