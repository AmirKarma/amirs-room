import { useLayoutEffect, useRef, useState } from 'react';
import { TV_PLAYER_MIN_PX } from '../../lib/tvApproach';
import { loadYouTubePlayer } from '../../lib/youtubePlayer';
import type { TrailerTransport } from '../../lib/mediaCoordinator';
import { FavoriteTapePoster, type FavoriteTape } from './FavoriteTapes';

const FIT_TOLERANCE = 2;

export function TapeTrailer({
  tape,
  startSeconds,
  epoch,
  surfaceMode,
  spatialVisible,
  reducedMotion,
  transportRef,
  onPositionChange,
  onPlaying,
  onEnded,
  onMessage,
}: {
  tape: FavoriteTape;
  startSeconds: number;
  epoch: number;
  surfaceMode: 'focused' | 'room';
  spatialVisible: boolean;
  reducedMotion: boolean;
  transportRef: React.MutableRefObject<TrailerTransport | null>;
  onPositionChange: (sec: number) => void;
  onPlaying: (playing: boolean, epoch: number) => void;
  onEnded: (epoch: number) => void;
  onMessage: (message: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const latest = useRef({
    onPlaying,
    onEnded,
    onMessage,
    onPositionChange,
    surfaceMode,
    spatialVisible,
    epoch,
    startSeconds,
  });
  const [compliant, setCompliant] = useState(false);
  const [failed, setFailed] = useState(false);

  const compliantRef = useRef(false);
  const playerRef = useRef<YT.Player | null>(null);
  const readyRef = useRef(false);
  const resumeOnCompliantRef = useRef(true);
  const compliancePausedRef = useRef(false);
  const externallyPausedRef = useRef(false);

  useLayoutEffect(() => {
    latest.current = {
      onPlaying,
      onEnded,
      onMessage,
      onPositionChange,
      surfaceMode,
      spatialVisible,
      epoch,
      startSeconds,
    };
  });

  // Continuously verify YouTube's >= 200x200px visible, front-facing, unoccluded, & in-viewport requirement
  useLayoutEffect(() => {
    const host = box.current;
    if (!host) return;

    let raf = 0;

    function checkCompliance() {
      if (!host) return;
      let next = latest.current.spatialVisible && !document.hidden;

      if (next && latest.current.surfaceMode === 'focused') {
        const rect = host.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const inViewport =
          Math.min(rect.right, vw) - Math.max(rect.left, 0) >= TV_PLAYER_MIN_PX &&
          Math.min(rect.bottom, vh) - Math.max(rect.top, 0) >= TV_PLAYER_MIN_PX &&
          rect.left >= -FIT_TOLERANCE &&
          rect.top >= -FIT_TOLERANCE &&
          rect.right <= vw + FIT_TOLERANCE &&
          rect.bottom <= vh + FIT_TOLERANCE;

        let fitsContainer = true;
        const surface = host.closest<HTMLElement>('.tv-smart-surface');
        const chrome = surface?.querySelector<HTMLElement>('.tv-smart-chrome');
        const panel = surface?.querySelector<HTMLElement>('.tv-panel-scroll');
        const frame = surface?.hasAttribute('data-tv-compact') ? chrome : panel;
        if (frame) {
          const bounds = frame.getBoundingClientRect();
          const visibleWidth = Math.min(rect.right, bounds.right, vw) - Math.max(rect.left, bounds.left, 0);
          const visibleHeight = Math.min(rect.bottom, bounds.bottom, vh) - Math.max(rect.top, bounds.top, 0);
          fitsContainer = visibleWidth >= TV_PLAYER_MIN_PX && visibleHeight >= TV_PLAYER_MIN_PX;
        }
        next = inViewport && fitsContainer;
      }

      if (next !== compliantRef.current) {
        compliantRef.current = next;
        setCompliant(next);
        const p = playerRef.current;
        if (!next) {
          if (readyRef.current && p?.getPlayerState) {
            const st = p.getPlayerState();
            if (st === YT.PlayerState.PLAYING || st === YT.PlayerState.BUFFERING) {
              resumeOnCompliantRef.current = true;
              compliancePausedRef.current = true;
              if (p.getCurrentTime) latest.current.onPositionChange(p.getCurrentTime());
              p.pauseVideo();
            }
          }
          if (latest.current.surfaceMode === 'focused' && !document.hidden) {
            latest.current.onMessage(
              'The TV screen is too small for the trailer. Try landscape or a larger window.'
            );
          }
        } else {
          compliancePausedRef.current = false;
          if (
            readyRef.current &&
            p &&
            resumeOnCompliantRef.current &&
            !externallyPausedRef.current
          ) {
            p.playVideo();
          }
        }
      }
    }

    const scheduleCheck = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; checkCompliance(); });
    };
    const observer = new ResizeObserver(scheduleCheck);
    observer.observe(host);
    const surface = host.closest('.tv-smart-surface');
    if (surface) observer.observe(surface);
    const chrome = surface?.querySelector('.tv-smart-chrome');
    if (chrome) observer.observe(chrome);

    document.addEventListener('visibilitychange', checkCompliance);
    window.addEventListener('resize', scheduleCheck);
    // Scroll events on both the panel and page can move the iframe out of view.
    window.addEventListener('scroll', scheduleCheck, true);
    window.visualViewport?.addEventListener('resize', scheduleCheck);
    window.visualViewport?.addEventListener('scroll', scheduleCheck);
    checkCompliance();
    scheduleCheck();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener('visibilitychange', checkCompliance);
      window.removeEventListener('resize', scheduleCheck);
      window.removeEventListener('scroll', scheduleCheck, true);
      window.visualViewport?.removeEventListener('resize', scheduleCheck);
      window.visualViewport?.removeEventListener('scroll', scheduleCheck);
    };
  }, [surfaceMode, spatialVisible]);

  // Persistent single YT.Player lifecycle for this tape (survives Step back & camera transitions!)
  useLayoutEffect(() => {
    const container = mount.current;
    if (failed || !container) return;

    let player: YT.Player | undefined;
    let disposed = false;
    let ready = false;
    let attemptedPlay = false;
    let readyTimeout: number | undefined;
    let startTimeout: number | undefined;
    let checkpoint: number | undefined;
    const myEpoch = latest.current.epoch;
    const initialStart = Math.floor(latest.current.startSeconds || 0);

    resumeOnCompliantRef.current = true;
    externallyPausedRef.current = false;

    const input = {
      play: 'Press Play on the trailer.',
      unavailable: 'This trailer is unavailable on the TV.',
    };

    function tryStart() {
      if (!ready || !compliantRef.current || document.hidden || attemptedPlay || disposed) return;
      if (externallyPausedRef.current) return;
      attemptedPlay = true;
      startTimeout = window.setTimeout(() => {
        if (!disposed) latest.current.onMessage(input.play);
      }, 5000);
      player?.playVideo();
    }

    function fail() {
      if (disposed) return;
      clearTimeout(startTimeout);
      clearTimeout(readyTimeout);
      player?.stopVideo?.();
      latest.current.onPlaying(false, myEpoch);
      latest.current.onMessage(input.unavailable);
      setFailed(true);
    }

    latest.current.onMessage('Loading trailer…');

    const insert = window.setTimeout(() => {
      readyTimeout = window.setTimeout(fail, 15000);
      loadYouTubePlayer()
        .then(() => {
          if (disposed) return;
          const iframe = document.createElement('iframe');
          const url = new URL(`https://www.youtube.com/embed/${tape.trailerId}`);
          url.search = new URLSearchParams({
            enablejsapi: '1',
            origin: window.location.origin,
            playsinline: '1',
            rel: '0',
            ...(initialStart > 0 ? { start: String(initialStart) } : {}),
          }).toString();
          iframe.src = url.toString();
          iframe.title = `${tape.title} — official trailer`;
          iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
          iframe.allowFullscreen = true;
          iframe.referrerPolicy = 'strict-origin-when-cross-origin';
          container.replaceChildren(iframe);

          player = new YT.Player(iframe, {
            events: {
              onReady: () => {
                if (disposed) return;
                ready = true;
                readyRef.current = true;
                playerRef.current = player ?? null;
                clearTimeout(readyTimeout);
                transportRef.current = {
                  pause: () => {
                    externallyPausedRef.current = true;
                    resumeOnCompliantRef.current = false;
                    if (player?.getCurrentTime) {
                      latest.current.onPositionChange(player.getCurrentTime());
                    }
                    player?.pauseVideo?.();
                  },
                  getCurrentTime: () => {
                    try {
                      return player?.getCurrentTime?.() ?? 0;
                    } catch {
                      return 0;
                    }
                  },
                };
                latest.current.onMessage(input.play);
                tryStart();
              },
              onStateChange: ({ data }) => {
                if (disposed) return;
                if (data === YT.PlayerState.PLAYING || data === YT.PlayerState.BUFFERING) {
                  if (!compliantRef.current || document.hidden) {
                    resumeOnCompliantRef.current = true;
                    player?.pauseVideo?.();
                    return;
                  }
                  externallyPausedRef.current = false;
                  resumeOnCompliantRef.current = true;
                  if (data === YT.PlayerState.PLAYING) {
                    clearTimeout(startTimeout);
                    latest.current.onMessage('');
                    latest.current.onPlaying(true, myEpoch);
                  }
                } else if (data === YT.PlayerState.PAUSED) {
                  if (player?.getCurrentTime) {
                    latest.current.onPositionChange(player.getCurrentTime());
                  }
                  if (compliancePausedRef.current) {
                    // Async PAUSED event caused by our own compliance/occlusion pause — keep resume flag intact!
                    compliancePausedRef.current = false;
                  } else if (compliantRef.current && !document.hidden) {
                    // Visitor manually paused while visible
                    resumeOnCompliantRef.current = false;
                  }
                  latest.current.onPlaying(false, myEpoch);
                } else if (data === YT.PlayerState.ENDED) {
                  clearTimeout(startTimeout);
                  latest.current.onPositionChange(0);
                  latest.current.onEnded(myEpoch);
                }
              },
              onAutoplayBlocked: () => {
                if (disposed) return;
                clearTimeout(startTimeout);
                latest.current.onPlaying(false, myEpoch);
                latest.current.onMessage(input.play);
              },
              onError: fail,
            },
          });

          checkpoint = window.setInterval(() => {
            if (!disposed && ready && player?.getCurrentTime && player?.getPlayerState) {
              if (player.getPlayerState() === YT.PlayerState.PLAYING) {
                latest.current.onPositionChange(player.getCurrentTime());
              }
            }
          }, 1000);
        })
        .catch(fail);
    }, reducedMotion ? 0 : 120);

    return () => {
      disposed = true;
      readyRef.current = false;
      playerRef.current = null;
      transportRef.current = null;
      clearTimeout(insert);
      clearTimeout(readyTimeout);
      clearTimeout(startTimeout);
      clearInterval(checkpoint);
      if (ready && player?.getCurrentTime) {
        try {
          latest.current.onPositionChange(player.getCurrentTime());
        } catch {
          // ignore
        }
      }
      player?.destroy();
      container.replaceChildren();
    };
  }, [failed, tape.trailerId, tape.title, reducedMotion, transportRef]);

  return (
    <div ref={box} className="tv-trailer" data-compliant={compliant}>
      <FavoriteTapePoster tape={tape} />
      {!failed && (
        <div
          ref={mount}
          className="tv-trailer-mount"
          style={compliant ? undefined : { visibility: 'hidden', pointerEvents: 'none' }}
        />
      )}
    </div>
  );
}
