import { audioEngine } from './audioEngine';
import type { Vector3 } from 'three';

export class LiliSpatialAudio {
  private context?: AudioContext;
  private pan?: PannerNode;
  private purrGain?: GainNode;
  private purrBuffer?: AudioBuffer;
  private meowBuffer?: AudioBuffer;
  private purr?: AudioBufferSourceNode;
  private meow?: AudioBufferSourceNode;
  private purrLevel = 0;
  private purrStopsAt = 0;
  private nextPosition = 0;
  private pendingMeowUntil = 0;
  private readonly downloads = new AbortController();

  public get isPrepared() {
    return !!this.pan;
  }

  /** Reuse the room's unlocked audio context and volume without changing its transport. */
  public prepare(): void {
    if (this.context) return;
    try {
      const room = audioEngine.getRoomAudioBus();
      this.context = room.context;
      this.pan = new PannerNode(room.context, {
        panningModel: 'equalpower', distanceModel: 'inverse', refDistance: .9,
        maxDistance: 9, rolloffFactor: 1.65,
      });
      this.purrGain = new GainNode(room.context, { gain: 0 });
      this.purrGain.connect(this.pan);
      this.pan.connect(room.output);
      const load = async (name: string) => {
        const response = await fetch(`${import.meta.env.BASE_URL}audio/${name}.wav`, { signal: this.downloads.signal });
        if (!response.ok) return;
        return room.context.decodeAudioData(await response.arrayBuffer());
      };
      void load('lili-purr').then(buffer => { this.purrBuffer = buffer; }).catch(() => {});
      void load('lili-meow').then(buffer => { this.meowBuffer = buffer; }).catch(() => {});
    } catch {
      // The room can still animate when Web Audio is unavailable.
    }
  }

  public update(position: Vector3, level: number, vocal: boolean): void {
    const { context, pan, purrGain } = this;
    if (!context || !pan || !purrGain || context.state !== 'running') return;
    const now = context.currentTime;

    if (vocal && !this.meow) this.pendingMeowUntil = now + .55;
    const meowing = this.pendingMeowUntil > now && this.meowBuffer && !this.meow;

    if ((level > 0 || this.purr || this.meow || meowing) && now >= this.nextPosition) {
      this.nextPosition = now + .045;
      // The listener's default axes match camera space (+X right, -Z forward).
      pan.positionX.setTargetAtTime(position.x, now, .045);
      pan.positionY.setTargetAtTime(position.y, now, .045);
      pan.positionZ.setTargetAtTime(position.z, now, .045);
    }

    if (level > 0 && !this.purr && this.purrBuffer) {
      const source = context.createBufferSource();
      source.buffer = this.purrBuffer;
      source.loop = true;
      source.connect(purrGain);
      source.start(now, Math.random() * source.buffer.duration);
      this.purr = source;
      this.purrStopsAt = 0;
    }
    const gain = this.purr ? level * .36 : 0;
    if (gain !== this.purrLevel) {
      purrGain.gain.setTargetAtTime(gain, now, gain > this.purrLevel ? .17 : .25);
      this.purrLevel = gain;
      if (gain === 0) this.purrStopsAt = now + 1.25;
    }
    if (this.purr && gain === 0 && now >= this.purrStopsAt) {
      this.purr.stop();
      this.purr.disconnect();
      this.purr = undefined;
    }

    if (meowing) {
      this.pendingMeowUntil = 0;
      const source = context.createBufferSource();
      source.buffer = this.meowBuffer!;
      const fade = new GainNode(context, { gain: 0 });
      fade.gain.linearRampToValueAtTime(.32, now + .05);
      fade.gain.setTargetAtTime(0, now + Math.max(.08, source.buffer.duration - .18), .055);
      source.connect(fade).connect(pan);
      source.onended = () => {
        source.disconnect();
        fade.disconnect();
        if (this.meow === source) this.meow = undefined;
      };
      this.meow = source;
      source.start();
    }
  }

  /** Iconic soft feline "brrrp!" activation trill when booped, woken, or zooming */
  public playChirp(): void {
    this.prepare();
    const { context, pan } = this;
    if (!context || !pan || context.state !== 'running') return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const lfo = context.createOscillator();
    const lfoGain = context.createGain();
    const g = context.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);

    lfo.type = 'sine';
    lfo.frequency.value = 34;
    lfoGain.gain.value = 32;
    lfo.connect(lfoGain).connect(osc.frequency);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.26);

    osc.connect(g).connect(pan);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.28);
    lfo.stop(now + 0.28);
  }

  /** Crisp subtle kibble crunch burst while munching treats */
  public playCrunch(): void {
    this.prepare();
    const { context, pan } = this;
    if (!context || !pan || context.state !== 'running') return;
    const now = context.currentTime;
    [0, 0.11].forEach((offset, idx) => {
      const dur = 0.055;
      const len = Math.max(1, Math.floor(context.sampleRate * dur));
      const buf = context.createBuffer(1, len, context.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      const src = context.createBufferSource();
      src.buffer = buf;
      const bp = context.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = idx === 0 ? 2200 : 2850;
      bp.Q.value = 1.6;
      const g = context.createGain();
      g.gain.setValueAtTime(0.12, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      src.connect(bp).connect(g).connect(pan);
      src.start(now + offset);
    });
  }

  /** Adorable tiny cat "pff-tchu!" sneeze */
  public playSneeze(): void {
    this.prepare();
    const { context, pan } = this;
    if (!context || !pan || context.state !== 'running') return;
    const now = context.currentTime;
    const dur = 0.18;
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buf = context.createBuffer(1, len, context.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const u = i / len;
      data[i] = (Math.random() * 2 - 1) * Math.sin(u * Math.PI) * Math.exp(-u * 2.2);
    }
    const src = context.createBufferSource();
    src.buffer = buf;
    const hp = context.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3400, now);
    hp.frequency.exponentialRampToValueAtTime(1400, now + dur);
    hp.Q.value = 1.1;
    const g = context.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(hp).connect(g).connect(pan);
    src.start(now);
  }

  /** Classic rapid cat "ek-ek-ek" hunter chattering for laser / pigeons */
  public playEkEk(): void {
    this.prepare();
    const { context, pan } = this;
    if (!context || !pan || context.state !== 'running') return;
    const now = context.currentTime;
    [0, 0.095, 0.19].forEach((offset, idx) => {
      const osc = context.createOscillator();
      const g = context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(680 + idx * 45, now + offset);
      osc.frequency.exponentialRampToValueAtTime(420, now + offset + 0.065);
      const bp = context.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450;
      bp.Q.value = 2.4;
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.075, now + offset + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.072);
      osc.connect(bp).connect(g).connect(pan);
      osc.start(now + offset);
      osc.stop(now + offset + 0.08);
    });
  }

  public quiet(): void {
    this.pendingMeowUntil = 0;
    if (this.meow) {
      this.meow.stop();
      this.meow = undefined;
    }
    if (!this.purr || !this.context || !this.purrGain) return;
    const stop = this.context.currentTime + .5;
    this.purrGain.gain.setTargetAtTime(0, this.context.currentTime, .10);
    const fading = this.purr;
    fading.onended = () => {
      fading.disconnect();
      if (this.purr === fading) this.purr = undefined;
    };
    fading.stop(stop);
    this.purrStopsAt = stop;
    this.purrLevel = 0;
  }

  public dispose(): void {
    this.downloads.abort();
    this.purr?.stop();
    this.purr?.disconnect();
    this.meow?.stop();
    this.pan?.disconnect();
    this.purrGain?.disconnect();
  }
}
