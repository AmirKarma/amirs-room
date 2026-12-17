/**
 * Tactile analog Web Audio engine:
 * - Warm vinyl dust crackle
 * - 4 distinct gentle musical motifs (Persian santoor, felt piano, cinema strings, warm Rhodes)
 * - Optional real audioUrl playback if the user drops .mp3/.ogg files in public/audio/
 * - Tiny handcrafted sound effects: door knock/creak, Lili's gentle purr, Spider-Man web thwip
 */

export type MotifPreset = 'persian-santoor' | 'felt-piano' | 'cinema-strings' | 'warm-rhodes';

class AnalogAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crackleNode: AudioBufferSourceNode | null = null;
  private crackleGain: GainNode | null = null;
  private timer: number | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private volume = 0.55;
  private playing = false;
  private step = 0;
  private playbackRequest = 0;
  private soundtrackGain: GainNode | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getRoomAudioBus(): { context: AudioContext; output: GainNode } {
    return { context: this.ensureContext(), output: this.masterGain! };
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
    if (this.htmlAudio) {
      this.htmlAudio.volume = this.volume;
    }
  }

  public getVolume() {
    return this.volume;
  }

  private startCrackle(ctx: AudioContext) {
    this.stopCrackle();
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      // Very gentle warm analog hiss + occasional soft dust tick
      const hiss = (Math.random() * 2 - 1) * 0.008;
      const pop = Math.random() > 0.9996 ? (Math.random() * 2 - 1) * 0.18 : 0;
      data[i] = hiss + pop;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.7;

    const g = ctx.createGain();
    g.gain.value = 0.35;

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain!);
    src.start();
    this.crackleNode = src;
    this.crackleGain = g;
  }

  private stopCrackle() {
    try {
      this.crackleNode?.stop();
      this.crackleNode?.disconnect();
      this.crackleGain?.disconnect();
    } catch {
      // ignore
    }
    this.crackleNode = null;
    this.crackleGain = null;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    attack = 0.02,
    filterFreq = 1600
  ) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    // Subtle warm tape pitch drift
    osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, filterFreq * 0.38), now + duration);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.soundtrackGain ?? this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playTrack(preset: MotifPreset, audioUrl?: string, onPlaying?: (playing: boolean) => void) {
    this.stopTrack();
    const request = this.playbackRequest;
    const startMotif = async () => {
      try {
        const ctx = this.ensureContext();
        if (ctx.state !== 'running') await ctx.resume();
        if (request !== this.playbackRequest) return;
        this.soundtrackGain = ctx.createGain();
        this.soundtrackGain.connect(this.masterGain!);
        this.playing = true;
        this.startCrackle(ctx);
        this.playTone(72, 0.14, 'sine', 0.14, 0.005, 160);
        this.startMotifLoop(preset);
        onPlaying?.(true);
      } catch {
        if (request === this.playbackRequest) onPlaying?.(false);
      }
    };
    if (!audioUrl) {
      void startMotif();
      return;
    }
    const audio = new Audio(audioUrl);
    this.htmlAudio = audio;
    audio.loop = true;
    audio.volume = this.volume;
    audio.onplaying = () => { if (this.htmlAudio === audio) onPlaying?.(true); };
    audio.onpause = audio.onwaiting = () => { if (this.htmlAudio === audio) onPlaying?.(false); };
    const fallback = () => {
      if (this.htmlAudio !== audio) return;
      this.htmlAudio = null;
      audio.pause();
      void startMotif();
    };
    audio.onerror = fallback;
    void audio.play().catch(fallback);
  }

  private startMotifLoop(preset: MotifPreset) {
    const sequences: Record<MotifPreset, { tempo: number; play: (s: number) => void }> = {
      // D-Dastgah / Hijaz-inspired tender plucked santoor over drone
      'persian-santoor': {
        tempo: 560,
        play: (s) => {
          const notes = [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 311.13, 293.66, 220.0, 293.66, 369.99];
          const n = notes[s % notes.length];
          this.playTone(n, 1.4, 'triangle', 0.11, 0.006, 2100);
          this.playTone(n * 2, 0.45, 'sine', 0.035, 0.004, 2800);
          if (s % 4 === 0) {
            this.playTone(146.83, 2.6, 'sine', 0.09, 0.12, 420);
          }
        },
      },
      // Felt upright piano waltz in Cmaj7 / Am9 / Fmaj7
      'felt-piano': {
        tempo: 680,
        play: (s) => {
          const chords = [
            [261.63, 329.63, 392.0, 493.88],
            [220.0, 261.63, 329.63, 493.88],
            [174.61, 220.0, 261.63, 329.63],
            [196.0, 246.94, 293.66, 440.0],
          ];
          const bar = Math.floor(s / 4) % chords.length;
          const chord = chords[bar];
          const note = chord[s % chord.length];
          this.playTone(note, 2.2, 'sine', 0.11, 0.03, 950);
          if (s % 4 === 0) {
            this.playTone(chord[0] / 2, 3.0, 'triangle', 0.075, 0.08, 420);
          }
        },
      },
      // Wong Kar-wai slow waltz warm bowed strings
      'cinema-strings': {
        tempo: 780,
        play: (s) => {
          const waltz = [
            [196.0, 233.08, 293.66],
            [196.0, 233.08, 349.23],
            [174.61, 220.0, 293.66],
            [146.83, 220.0, 329.63],
          ];
          const chord = waltz[Math.floor(s / 3) % waltz.length];
          const idx = s % 3;
          if (idx === 0) {
            this.playTone(chord[0] / 2, 2.5, 'triangle', 0.09, 0.18, 500);
          }
          this.playTone(chord[idx], 2.1, 'sine', 0.08, 0.24, 1100);
          this.playTone(chord[idx] * 1.5, 1.8, 'sine', 0.03, 0.3, 900);
        },
      },
      // Warm Rhodes & cozy acoustic Sunday loop
      'warm-rhodes': {
        tempo: 620,
        play: (s) => {
          const prog = [
            [246.94, 293.66, 369.99, 440.0],
            [196.0, 246.94, 293.66, 369.99],
            [220.0, 277.18, 329.63, 440.0],
            [185.0, 220.0, 277.18, 369.99],
          ];
          const chord = prog[Math.floor(s / 4) % prog.length];
          if (s % 4 === 0) {
            chord.forEach((f, i) => {
              window.setTimeout(() => {
                if (this.playing) this.playTone(f, 2.4, 'sine', 0.055, 0.04, 1250);
              }, i * 55);
            });
          } else {
            const melody = chord[(s * 2) % chord.length] * 2;
            this.playTone(melody, 1.1, 'triangle', 0.045, 0.02, 1300);
          }
        },
      },
    };

    const seq = sequences[preset];
    seq.play(0);
    this.step = 1;
    this.timer = window.setInterval(() => {
      if (!this.playing) return;
      seq.play(this.step++);
    }, seq.tempo);
  }

  public suspendTrack(onPlaying: (playing: boolean) => void) {
    const request = this.playbackRequest;
    const audio = this.htmlAudio;
    if (audio && !audio.paused) {
      audio.pause();
      onPlaying(false);
      return () => {
        if (this.htmlAudio === audio && this.playbackRequest === request) {
          void audio.play().catch(() => onPlaying(false));
        }
      };
    }
    if (!this.playing || !this.ctx || !this.soundtrackGain) return;
    const { ctx, soundtrackGain, crackleGain } = this;
    this.playing = false;
    soundtrackGain.gain.setValueAtTime(0, ctx.currentTime);
    crackleGain?.gain.setValueAtTime(0, ctx.currentTime);
    onPlaying(false);
    return () => {
      if (this.playbackRequest !== request) return;
      this.playing = true;
      soundtrackGain.gain.setValueAtTime(1, ctx.currentTime);
      crackleGain?.gain.setValueAtTime(.35, ctx.currentTime);
      onPlaying(true);
    };
  }

  public stopTrack() {
    this.playbackRequest++;
    this.soundtrackGain?.disconnect();
    this.soundtrackGain = null;
    this.playing = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio = null;
    }
    this.stopCrackle();
  }

  public playNeedleDrop() {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(76, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // ignore if AudioContext is locked
    }
  }

  public playDoorKnock() {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      [0, 0.16].forEach((offset) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(165, now + offset);
        osc.frequency.exponentialRampToValueAtTime(62, now + offset + 0.09);
        g.gain.setValueAtTime(0.22, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + offset);
        osc.stop(now + offset + 0.12);
      });
    } catch {
      // AudioContext blocked until gesture
    }
  }

  public playCatPurr() {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const g = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = 54;
      lfo.type = 'sine';
      lfo.frequency.value = 24;
      lfoGain.gain.value = 12;

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.25);
      g.gain.linearRampToValueAtTime(0.08, now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 1.4);
      lfo.stop(now + 1.4);
    } catch {
      // ignore
    }
  }

  public playWebThwip() {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(1680, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.22);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.1, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.26);
    } catch {
      // ignore
    }
  }

  public playLeafRustle(kind: 'ficus' | 'pothos' | 'eucalyptus' = 'ficus') {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const duration = kind === 'ficus' ? 0.34 : kind === 'pothos' ? 0.28 : 0.24;

      // Soft filtered noise burst shaped like leaves brushing past each other
      const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const flutter = 0.65 + 0.35 * Math.sin(t * Math.PI * (kind === 'eucalyptus' ? 9 : 6));
        const white = Math.random() * 2 - 1;
        prev = prev * 0.62 + white * 0.38;
        data[i] = prev * flutter;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(kind === 'ficus' ? 1450 : kind === 'pothos' ? 2150 : 3050, now);
      bp.frequency.exponentialRampToValueAtTime(
        kind === 'ficus' ? 880 : kind === 'pothos' ? 1420 : 2100,
        now + duration
      );
      bp.Q.value = kind === 'eucalyptus' ? 1.55 : 1.15;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0005, now);
      nGain.gain.linearRampToValueAtTime(kind === 'ficus' ? 0.14 : 0.11, now + 0.045);
      nGain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.masterGain!);
      noise.start(now);
      noise.stop(now + duration + 0.03);

      // Gentle woody/ceramic botanical harmonic (unique pitch per plant)
      const notes =
        kind === 'ficus'
          ? [329.63, 440.0]
          : kind === 'pothos'
            ? [440.0, 587.33]
            : [587.33, 783.99];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.042 : 0.028, start + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(start);
        osc.stop(start + 0.36);
      });
    } catch {
      // ignore if AudioContext is locked
    }
  }
}

export const audioEngine = new AnalogAudioEngine();
