import { useCallback, useRef, useState } from 'react';
import type { FavoriteTape } from '../components/overlays/FavoriteTapes';
import type { TvChannel } from './tvCartoonCanvas';

export interface TrailerTransport {
  pause: () => void;
  getCurrentTime: () => number;
}

export interface MusicSuspension {
  trackId: string;
  volume: number;
  resume: () => void;
}

export type AudioOwner = 'none' | 'music' | 'trailer';

interface CoordinatorDeps {
  defaultChannel: TvChannel;
  getActiveTrackId: () => string;
  getVolume: () => number;
  isMusicPlaying: () => boolean;
  suspendMusic: () => (() => void) | undefined;
}

/**
 * Centralized media coordinator owning:
 * 1. Persistent TV playback state (power, cartoon channel, active VHS tape, position, epoch)
 * 2. Coordinated audio priority between My Soundtrack and TV VHS trailers
 * 3. Race-condition & stale-event protection via monotonic powerEpoch
 */
export function useMediaCoordinator(deps: CoordinatorDeps) {
  const depsRef = useRef(deps);
  depsRef.current = deps;

  const [tvPowered, setTvPowered] = useState(true);
  const [tvChannel, setTvChannel] = useState<TvChannel>(deps.defaultChannel);
  const [activeTape, setActiveTape] = useState<FavoriteTape | null>(null);
  const [tapeRevision, setTapeRevision] = useState(0);
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const [trailerMessage, setTrailerMessage] = useState('');
  const [audioOwner, setAudioOwner] = useState<AudioOwner>('none');
  const [musicSuspendedForTrailer, setMusicSuspendedForTrailer] = useState(false);

  const tvPoweredRef = useRef(true);
  const activeTapeRef = useRef<FavoriteTape | null>(null);
  const powerEpochRef = useRef(0);
  const tapePositionRef = useRef(0);
  const interruptedMusicRef = useRef<MusicSuspension | null>(null);
  const trailerTransportRef = useRef<TrailerTransport | null>(null);

  const restoreInterruptedMusic = useCallback(() => {
    const saved = interruptedMusicRef.current;
    interruptedMusicRef.current = null;
    setMusicSuspendedForTrailer(false);
    if (!saved) {
      setAudioOwner((prev) => (prev === 'trailer' ? 'none' : prev));
      return;
    }
    setAudioOwner('music');
    saved.resume();
  }, []);

  const stopTrailerInternal = useCallback((restoreMusic: boolean) => {
    powerEpochRef.current += 1;
    trailerTransportRef.current?.pause();
    activeTapeRef.current = null;
    tapePositionRef.current = 0;
    setActiveTape(null);
    setTrailerPlaying(false);
    setTrailerMessage('');
    if (restoreMusic) {
      restoreInterruptedMusic();
    } else {
      setAudioOwner((prev) => (prev === 'trailer' ? 'none' : prev));
    }
  }, [restoreInterruptedMusic]);

  const selectTape = useCallback((tape: FavoriteTape) => {
    if (!tvPoweredRef.current) return;
    powerEpochRef.current += 1;
    activeTapeRef.current = tape;
    tapePositionRef.current = 0;
    setActiveTape(tape);
    setTapeRevision((r) => r + 1);
    setTrailerMessage('');
  }, []);

  const selectChannel = useCallback((channel: TvChannel) => {
    setTvChannel(channel);
    if (activeTapeRef.current || interruptedMusicRef.current) {
      stopTrailerInternal(true);
    }
  }, [stopTrailerInternal]);

  const clearTapeForTab = useCallback(() => {
    if (activeTapeRef.current || interruptedMusicRef.current) {
      stopTrailerInternal(true);
    }
  }, [stopTrailerInternal]);

  const toggleTvPower = useCallback(() => {
    const next = !tvPoweredRef.current;
    tvPoweredRef.current = next;
    setTvPowered(next);
    if (!next) {
      // Turning off TV immediately stops trailer playback, invalidates stale events, and restores interrupted music
      stopTrailerInternal(true);
    }
  }, [stopTrailerInternal]);

  const handleTrailerPlaying = useCallback((playing: boolean, epoch: number) => {
    // Reject outdated events from destroyed or powered-off players
    if (epoch !== powerEpochRef.current || !tvPoweredRef.current || !activeTapeRef.current) {
      return;
    }
    if (playing) {
      setTrailerPlaying(true);
      setAudioOwner('trailer');
      if (!interruptedMusicRef.current && depsRef.current.isMusicPlaying()) {
        const resume = depsRef.current.suspendMusic();
        if (resume) {
          interruptedMusicRef.current = {
            trackId: depsRef.current.getActiveTrackId(),
            volume: depsRef.current.getVolume(),
            resume,
          };
          setMusicSuspendedForTrailer(true);
        }
      }
    } else {
      setTrailerPlaying(false);
    }
  }, []);

  const handleTrailerEnded = useCallback((epoch: number) => {
    if (epoch !== powerEpochRef.current || !tvPoweredRef.current) {
      return;
    }
    // Natural trailer end: automatically return to last cartoon channel & restore interrupted music
    stopTrailerInternal(true);
  }, [stopTrailerInternal]);

  const handleManualMusicStart = useCallback(() => {
    // Visitor explicitly chose music: cancel any pending auto-resume and pause any active trailer
    interruptedMusicRef.current = null;
    setMusicSuspendedForTrailer(false);
    setAudioOwner('music');
    if (activeTapeRef.current) {
      const pos = trailerTransportRef.current?.getCurrentTime?.() ?? tapePositionRef.current;
      if (pos > 0) tapePositionRef.current = pos;
      trailerTransportRef.current?.pause();
      setTrailerPlaying(false);
    }
  }, []);

  const handleManualMusicPause = useCallback(() => {
    // Visitor explicitly paused music: never unexpectedly auto-resume later
    interruptedMusicRef.current = null;
    setMusicSuspendedForTrailer(false);
    setAudioOwner((prev) => (prev === 'music' ? 'none' : prev));
  }, []);

  const saveTapePosition = useCallback((sec: number) => {
    if (Number.isFinite(sec) && sec >= 0) {
      tapePositionRef.current = sec;
    }
  }, []);

  const resetAllOnExit = useCallback(() => {
    interruptedMusicRef.current = null;
    setMusicSuspendedForTrailer(false);
    stopTrailerInternal(false);
    setAudioOwner('none');
  }, [stopTrailerInternal]);

  return {
    tvPowered,
    tvChannel,
    activeTape,
    tapeRevision,
    tapePositionRef,
    trailerPlaying,
    trailerMessage,
    setTrailerMessage,
    audioOwner,
    musicSuspendedForTrailer,
    powerEpochRef,
    trailerTransportRef,
    selectTape,
    selectChannel,
    clearTapeForTab,
    toggleTvPower,
    handleTrailerPlaying,
    handleTrailerEnded,
    handleManualMusicStart,
    handleManualMusicPause,
    saveTapePosition,
    resetAllOnExit,
  };
}
