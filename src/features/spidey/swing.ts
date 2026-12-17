import * as T from 'three';
import { audioEngine } from '../../lib/audioEngine';
import { createSpideyFx } from './fx';
import { makeSpideyRig, scale, type AcrobatPose } from './rig';
import { getRoutineQuip, SPIDEY_ROUTINES } from './routines';
import { createShelfSilk } from './silk';

export { getRoutineQuip, SPIDEY_ROUTINES };

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const lerp = T.MathUtils.lerp;
const clamp = (n: number) => T.MathUtils.clamp(n, 0, 1);
const blend = (t: number) => {
  const a = clamp(t);
  return a * a * (3 - 2 * a);
};
const up = v(0, 1, 0);

// Iconic classic Spider-Man heroic crouch: right hand planted solidly on the oak shelf
// cleanly between his spread knees, left arm poised over his raised left knee, both boots flush!
const perch: AcrobatPose = {
  head: v(-0.22, -0.14, -0.05),
  lean: 0.74,
  twist: -0.20,
  hands: [v(-0.04, -0.42, 0.27), v(0.28, -0.02, 0.24)],
  feet: [v(-0.24, -0.43, 0.12), v(0.20, -0.43, -0.06)],
  elbows: [v(-0.56, 0.16, 0.24), v(0.86, 0.14, -0.18)],
  knees: [v(-0.68, 0.08, 0.92), v(0.68, 0.06, 0.84)],
  eyes: [1, 1],
};

// Alert standing / web-aiming pose on the shelf
const standAim: AcrobatPose = {
  head: v(-0.34, 0.04, 0.06),
  lean: 0.14,
  twist: -0.18,
  hands: [v(-0.18, 0.72, 0.34), v(0.28, 0.08, 0.24)],
  feet: [v(-0.18, -0.68, 0.08), v(0.18, -0.68, -0.04)],
  elbows: [v(-0.70, -0.12, 0.12), v(0.76, -0.18, -0.18)],
  knees: [v(-0.25, 0, 0.95), v(0.25, 0, 0.95)],
  eyes: [1, 1],
};

// Shaking / inspecting jammed wrist web-shooter in confusion
const inspectWrist: AcrobatPose = {
  head: v(0.22, -0.32, 0.14),
  lean: 0.34,
  twist: -0.12,
  hands: [v(-0.12, 0.30, 0.40), v(0.06, 0.24, 0.38)],
  feet: [v(-0.19, -0.64, 0.08), v(0.19, -0.64, -0.04)],
  elbows: [v(-0.82, -0.24, 0.05), v(0.80, -0.26, 0.08)],
  knees: [v(-0.30, 0, 0.95), v(0.30, 0, 0.95)],
  eyes: [0.30, 0.48],
};

// Double-hand web-slingshot reach (both arms outstretched skyward-outward!)
const doubleReach: AcrobatPose = {
  head: v(-0.18, 0.02, 0.04),
  lean: 0.08,
  twist: 0.0,
  hands: [v(-0.46, 0.86, 0.22), v(0.46, 0.86, 0.22)],
  feet: [v(-0.22, -0.52, 0.26), v(0.22, -0.56, -0.18)],
  elbows: [v(-0.92, 0.08, 0.12), v(0.92, 0.08, 0.12)],
  knees: [v(-0.42, 0, 0.95), v(0.42, 0, 0.95)],
  eyes: [1.26, 1.26],
};

// Flat wall-crawl sticky spider pose (all four limbs splayed against the plaster wall!)
const wallCrawlBase: AcrobatPose = {
  head: v(-0.28, 0.22, 0.10),
  lean: 0.12,
  twist: 0.06,
  hands: [v(-0.36, 0.56, 0.24), v(0.38, 0.28, 0.24)],
  feet: [v(-0.28, -0.34, 0.18), v(0.26, -0.56, 0.18)],
  elbows: [v(-0.95, 0.24, -0.20), v(0.95, 0.10, -0.20)],
  knees: [v(-0.92, 0.12, 0.42), v(0.92, -0.12, 0.42)],
  eyes: [0.34, 0.34],
};

// Peering suspiciously over the shelf edge looking for Zuckerwatte
const peerDown: AcrobatPose = {
  head: v(0.36, -0.18, 0.12),
  lean: 0.86,
  twist: -0.10,
  hands: [v(-0.26, -0.38, 0.34), v(0.26, -0.36, 0.32)],
  feet: [v(-0.21, -0.43, 0.08), v(0.19, -0.43, -0.08)],
  elbows: [v(-0.78, 0.22, -0.18), v(0.78, 0.22, -0.18)],
  knees: [v(-0.52, 0.05, 0.96), v(0.58, 0.05, 0.88)],
  eyes: [0.28, 0.28],
};

// Reaching skyward with right hand (side 0)
const reachRight: AcrobatPose = {
  head: v(-0.26, -0.10, 0.08),
  lean: 0.12,
  twist: -0.22,
  hands: [v(-0.19, 0.95, 0.20), v(0.36, 0.28, 0.30)],
  feet: [v(-0.20, -0.52, 0.25), v(0.22, -0.58, -0.16)],
  elbows: [v(-0.88, -0.08, 0.24), v(0.80, -0.25, -0.12)],
  knees: [v(-0.32, 0, 1.0), v(0.56, 0, 0.89)],
  eyes: [1.08, 1.08],
};

// Reaching skyward with left hand (side 1) for dual-hand web-swing transfers!
const reachLeft: AcrobatPose = {
  head: v(-0.22, 0.14, -0.08),
  lean: 0.12,
  twist: 0.22,
  hands: [v(-0.38, 0.26, 0.28), v(0.19, 0.95, 0.20)],
  feet: [v(-0.24, -0.58, -0.18), v(0.18, -0.46, 0.30)],
  elbows: [v(-0.82, -0.22, -0.14), v(0.88, -0.08, 0.24)],
  knees: [v(-0.54, 0, 0.89), v(0.34, 0, 1.0)],
  eyes: [1.05, 1.05],
};

// Dynamic Spider-Verse mid-air split-leg hero freeze pose!
const heroFreeze: AcrobatPose = {
  head: v(-0.08, 0.20, 0.12),
  lean: 0.24,
  twist: -0.32,
  hands: [v(-0.22, 0.90, 0.22), v(0.48, 0.32, 0.42)],
  feet: [v(-0.28, -0.28, 0.48), v(0.36, -0.62, -0.32)],
  elbows: [v(-0.86, 0.04, 0.16), v(0.92, -0.18, -0.12)],
  knees: [v(-0.74, 0.24, 0.92), v(0.42, -0.12, 0.86)],
  eyes: [0.56, 1.06],
};

// Iconic upside-down hanging pose (free hand waves / points / poses!)
const inverted: AcrobatPose = {
  head: v(0.14, 0.18, 0.10),
  lean: 0.14,
  twist: 0.12,
  hands: [v(-0.56, 0.12, 0.18), v(0.52, 0.28, 0.28)],
  feet: [v(0.08, -0.46, 0.22), v(0.28, -0.32, 0.34)],
  elbows: [v(-0.90, 0.20, -0.25), v(0.82, -0.38, 0.28)],
  knees: [v(-0.28, 0, 1.0), v(0.57, 0, 0.91)],
  eyes: [1, 1],
};

// Dramatic 3-point Superhero Landing on the oak shelf!
const landing: AcrobatPose = {
  head: v(0.24, 0.04, 0.06),
  lean: 0.80,
  twist: 0.22,
  hands: [v(-0.05, -0.43, 0.29), v(0.38, 0.10, -0.16)],
  feet: perch.feet,
  elbows: [v(-0.58, 0.20, 0.26), v(0.92, 0.18, -0.26)],
  knees: perch.knees,
  eyes: [0.85, 0.85],
};

function mixPose(to: AcrobatPose, a: AcrobatPose, b: AcrobatPose, w: number) {
  to.head.lerpVectors(a.head, b.head, w);
  to.lean = lerp(a.lean, b.lean, w);
  to.twist = lerp(a.twist, b.twist, w);
  for (const pair of ['hands', 'feet', 'elbows', 'knees'] as const) {
    to[pair][0].lerpVectors(a[pair][0], b[pair][0], w);
    to[pair][1].lerpVectors(a[pair][1], b[pair][1], w);
  }
  const ea = a.eyes ?? [1, 1];
  const eb = b.eyes ?? [1, 1];
  to.eyes = [lerp(ea[0], eb[0], w), lerp(ea[1], eb[1], w)];
  to.gesture = 0;
}

type Sound = 'thwip' | 'air' | 'contact' | 'sputter' | 'pop' | 'sense' | 'slingshot' | 'wall';

function playSound(kind: Sound, distance: number, pan: number) {
  try {
    const { context, output } = audioEngine.getRoomAudioBus();
    const now = context.currentTime;
    const gain = context.createGain();
    const panner = context.createStereoPanner();
    const filter = context.createBiquadFilter();
    panner.pan.value = pan;
    filter.connect(gain).connect(panner).connect(output);

    if (kind === 'air' || kind === 'sputter') {
      const time = kind === 'sputter' ? 0.11 : 0.30;
      const noise = context.createBufferSource();
      const buffer = context.createBuffer(1, Math.ceil(time * context.sampleRate), context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (kind === 'sputter' ? 0.65 : 0.52);
      noise.buffer = buffer;
      filter.type = 'bandpass';
      filter.Q.value = kind === 'sputter' ? 2.4 : 0.78;
      filter.frequency.setValueAtTime(kind === 'sputter' ? 1850 : 1220, now);
      filter.frequency.exponentialRampToValueAtTime(kind === 'sputter' ? 420 : 440, now + time);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime((kind === 'sputter' ? 0.045 : 0.026) / (1 + distance * 0.25), now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + time);
      noise.connect(filter);
      noise.onended = () => { noise.disconnect(); filter.disconnect(); gain.disconnect(); panner.disconnect(); };
      noise.start(now);
      return;
    }

    const osc = context.createOscillator();
    const time = kind === 'contact' ? 0.16 : kind === 'sense' ? 0.28 : kind === 'slingshot' ? 0.32 : kind === 'wall' ? 0.08 : kind === 'pop' ? 0.11 : 0.22;
    osc.type = kind === 'contact' ? 'triangle' : kind === 'slingshot' ? 'sawtooth' : 'sine';
    if (kind === 'thwip') {
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(1820, now + 0.032);
      osc.frequency.exponentialRampToValueAtTime(250, now + time);
    } else if (kind === 'sense') {
      // Shimmering electric comic Spider-Sense tingle!
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(1480, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(1720, now + time);
    } else if (kind === 'slingshot') {
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(210, now + time);
    } else if (kind === 'wall') {
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + time);
    } else if (kind === 'pop') {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
      osc.frequency.exponentialRampToValueAtTime(490, now + time);
    } else {
      osc.frequency.setValueAtTime(132, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + time);
    }
    filter.type = 'lowpass';
    filter.frequency.value = kind === 'contact' ? 420 : kind === 'slingshot' ? 1400 : 2400;
    const peak = kind === 'sense' ? 0.032 : kind === 'wall' ? 0.038 : kind === 'pop' ? 0.042 : 0.066;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak / (1 + distance * 0.25), now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + time);
    osc.connect(filter);
    osc.onended = () => { osc.disconnect(); filter.disconnect(); gain.disconnect(); panner.disconnect(); };
    osc.start(now);
    osc.stop(now + time + 0.01);
  } catch { /* Audio may be unavailable in the current browser. */ }
}

export function createShelfAcrobat(shelf: T.Vector3, anchorHome: T.Vector3) {
  const rig = makeSpideyRig();
  const home = shelf.clone().add(v(0, 0.526 * scale, 0));

  // Dual independent web silk lines (right wrist & left wrist!) + Spider-Verse FX bundle!
  const silkR = createShelfSilk();
  const silkL = createShelfSilk();
  const fx = createSpideyFx();
  const effectsGroup = new T.Group();
  effectsGroup.name = 'CollectibleEffectsGroup';
  effectsGroup.add(silkR.mesh, silkL.mesh, fx.group);

  // Safe collision-free ceiling & wall landmarks relative to Spider-Man's shelf in the Altbau room:
  // (shelf is at x = -0.185, y = 2.088, z = +2.94; ceiling is y = 3.18; TV wall is z = +3.10)
  const anchorLeft = v(shelf.x + 0.88, anchorHome.y, shelf.z - 0.92);    // high left above TV airspace
  const anchorRight = v(shelf.x - 0.66, anchorHome.y, shelf.z - 1.12);   // high right toward open lounge
  const anchorCenter = v(shelf.x + 0.26, anchorHome.y, shelf.z - 1.66);  // high center room (well clear of Akari lantern!)
  const wallStart = v(shelf.x + 0.52, shelf.y + 0.42, shelf.z + 0.04);   // bare plaster wall above books
  const wallEnd = v(shelf.x + 1.06, shelf.y + 0.58, shelf.z + 0.04);     // horizontal wall-crawl destination

  // Smooth multi-point spline helper for wide, natural acrobatic swing arcs
  const evalCurve = (pts: T.Vector3[], t: number, out: T.Vector3) => {
    const n = pts.length - 1;
    const scaled = clamp(t) * n;
    const i = Math.min(n - 1, Math.floor(scaled));
    const f = scaled - i;
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n, i + 2)];
    const f2 = f * f, f3 = f2 * f;
    out.set(
      0.5 * ((2 * p1.x) + (-p0.x + p2.x) * f + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * f2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * f3),
      0.5 * ((2 * p1.y) + (-p0.y + p2.y) * f + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * f2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * f3),
      0.5 * ((2 * p1.z) + (-p0.z + p2.z) * f + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * f2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * f3),
    );
    return out;
  };

  // Precomputed clean room-wide flight paths (all verified clear of TV, shelf, books, plant & Akari lantern!)
  const tourOutPts = [
    home.clone(),
    v(shelf.x + 0.45, 2.05, shelf.z - 0.65),
    v(shelf.x + 0.92, 1.88, shelf.z - 1.15),
    v(shelf.x + 0.42, 2.18, shelf.z - 1.48),
    v(shelf.x + 0.16, 2.02, shelf.z - 1.56), // close-up upside-down hang spot!
  ];
  const tourBackPts = [
    v(shelf.x + 0.16, 2.02, shelf.z - 1.56),
    v(shelf.x - 0.18, 2.38, shelf.z - 1.02),
    v(shelf.x - 0.08, 2.54, shelf.z - 0.42),
    home.clone(),
  ];

  const fig8Pts = [
    home.clone(),
    v(shelf.x - 0.62, 1.98, shelf.z - 0.72),
    v(shelf.x - 0.74, 1.86, shelf.z - 1.38),
    v(shelf.x + 0.08, 2.14, shelf.z - 1.54),
    v(shelf.x + 0.88, 1.94, shelf.z - 1.24),
    v(shelf.x + 0.52, 2.12, shelf.z - 1.44), // Spider-Verse slow-mo hero freeze spot!
  ];
  const fig8BackPts = [
    v(shelf.x + 0.52, 2.12, shelf.z - 1.44),
    v(shelf.x + 0.18, 2.48, shelf.z - 0.85),
    v(shelf.x - 0.05, 2.52, shelf.z - 0.34),
    home.clone(),
  ];

  const pose: AcrobatPose = {
    head: v(), lean: 0, twist: 0,
    hands: [v(), v()], feet: [v(), v()], elbows: [v(), v()], knees: [v(), v()],
    eyes: [1, 1],
  };

  const position = v(), handR = v(), handL = v(), headC = v(), cameraSpace = v(), scratch = v();
  let elapsed = 0, busy = false, small = false, startYaw = 0, variant = -1, shadowInterval = 0;
  let previous = 0;
  let activeQuip: string | null = null;

  // Hover anticipation state (subtle curious side-eye + mini Spider-Sense when cursor hovers!)
  let hoverTarget = false;
  let hoverBlend = 0;
  let hoverYaw = 0;
  let hoverClock = 0;
  let hoverSenseFlash = 0;

  function reset() {
    busy = false;
    elapsed = 0;
    activeQuip = null;
    hoverTarget = false;
    hoverBlend = 0;
    hoverSenseFlash = 0;
    silkR.mesh.visible = false;
    silkL.mesh.visible = false;
    fx.hideAll();
    rig.setShelfShadow(1);
    rig.root.position.copy(home);
    rig.root.rotation.set(0, Math.PI, 0, 'YXZ');
    rig.pose(perch);
  }
  reset();

  function sound(camera: T.Camera, kind: Sound) {
    cameraSpace.copy(rig.root.position).applyMatrix4(camera.matrixWorldInverse);
    playSound(kind, cameraSpace.length(), T.MathUtils.clamp(cameraSpace.x / (Math.abs(cameraSpace.z) + 0.1), -0.8, 0.8));
  }

  function triggerAt(t: number, mark: number, camera: T.Camera, kind: Sound) {
    if (previous < mark && t >= mark) sound(camera, kind);
  }

  return {
    actor: rig.root,
    web: effectsGroup,
    get active() { return busy; },
    get animating() { return busy || hoverBlend > 0.004 || hoverTarget; },
    get quip() { return activeQuip; },
    headWorld(out: T.Vector3) { return rig.headWorld(out); },
    setHover(hovered: boolean, camera: T.Camera) {
      if (busy) { hoverTarget = false; return; }
      if (hovered && !hoverTarget) {
        hoverSenseFlash = 1.0;
        scratch.copy(camera.position).sub(home);
        hoverYaw = T.MathUtils.clamp(Math.atan2(-scratch.x, -scratch.z), -0.65, 0.65);
      }
      hoverTarget = hovered;
    },
    activate(camera: T.Camera, reduced: boolean) {
      if (busy) return false;
      busy = true;
      small = reduced;
      hoverTarget = false;
      hoverBlend = 0;
      hoverSenseFlash = 0;
      elapsed = 0;
      previous = 0;
      shadowInterval = 0;
      variant = (variant + 1) % SPIDEY_ROUTINES.length;
      activeQuip = null;
      scratch.copy(camera.position).sub(home);
      startYaw = T.MathUtils.clamp(Math.atan2(-scratch.x, -scratch.z), -0.62, 0.62);
      try { audioEngine.getRoomAudioBus(); } catch { /* Gesture still starts the animation. */ }
      return true;
    },
    update(dt: number, camera: T.Camera, reduced: boolean) {
      // --- IDLE HOVER ANTICIPATION ("He knows your cursor is over him!") ---
      if (!busy) {
        const target = hoverTarget && !reduced ? 1 : 0;
        const speed = target > hoverBlend ? 6.5 : 8.5;
        const next = hoverBlend + (target - hoverBlend) * Math.min(1, dt * speed);
        const changed = Math.abs(next - hoverBlend) > 0.0008 || hoverSenseFlash > 0.01;
        hoverBlend = next < 0.003 && target === 0 ? 0 : next;
        hoverSenseFlash = Math.max(0, hoverSenseFlash - dt * 2.2);
        hoverClock += dt;

        if (!changed) return false;
        mixPose(pose, perch, landing, hoverBlend * 0.14);
        pose.head.y += hoverYaw * hoverBlend * 0.85;
        pose.head.x -= 0.14 * hoverBlend;
        pose.head.z += 0.10 * hoverBlend;
        // Curious cocked-eyebrow lens squint!
        pose.eyes = [lerp(1, 0.46, hoverBlend), lerp(1, 1.14, hoverBlend)];
        rig.root.position.copy(home);
        rig.root.rotation.set(0, Math.PI, 0, 'YXZ');
        rig.pose(pose);
        rig.headCenterWorld(headC);
        fx.updateSense(headC, camera, hoverSenseFlash * 0.85, hoverClock);
        return false;
      }

      if (reduced && !small) { reset(); return true; }
      elapsed += dt;
      const totalDur = small ? 2.15 : SPIDEY_ROUTINES[variant].duration;
      if (elapsed >= totalDur) { reset(); return true; }

      const t = elapsed;
      activeQuip = getRoutineQuip(variant, t, small);
      position.copy(home);
      let yaw = Math.PI, pitch = 0, roll = 0;
      let silkRAmt = 0, silkRShoot = 1, silkRAnchor = anchorHome;
      let silkLAmt = 0, silkLShoot = 1, silkLAnchor = anchorCenter;
      let senseIntensity = 0;
      let landingPuffP = 0;
      let onShelf = 1;

      if (small) {
        // Accessible reduced-motion gag: shelf wink, wave & Spider-Sense pop!
        const env = Math.sin(Math.PI * clamp(t / 2.15)) ** 2;
        mixPose(pose, perch, landing, env * 0.30);
        pose.head.y += startYaw * env * 0.8;
        pose.head.x -= env * 0.14;
        pose.hands[1].y += env * 0.34;
        pose.gesture = 0.45 * Math.sin(t * 16) * env;
        pose.eyes = [lerp(1, 0.12, env), lerp(1, 1.12, env)];
        senseIntensity = t < 0.65 ? Math.sin(clamp(t / 0.65) * Math.PI) : 0;
      } else if (variant === 0) {
        // ==================== ROUTINE 0: DUAL-WEB ROOM TOUR & UPSIDE-DOWN WINK ====================
        if (t < 0.85) {
          // Spider-Sense comic lightning tingles + Toy Story startled jump!
          const a = clamp(t / 0.85);
          const hop = Math.sin(clamp(a / 0.45) * Math.PI);
          const look = blend(a / 0.32);
          mixPose(pose, perch, landing, look * 0.32);
          position.y += 0.036 * hop;
          pose.head.y += startYaw * look * 1.1;
          pose.head.x -= 0.18 * look;
          pose.eyes = [lerp(1, 1.26, look), lerp(1, 1.26, look)];
          senseIntensity = Math.sin(clamp(a / 0.82) * Math.PI);
          onShelf = 1 - hop * 0.65;
          triggerAt(t, 0.06, camera, 'sense');
          triggerAt(t, 0.12, camera, 'pop');
        } else if (t < 3.15) {
          // Sweeping dual-web room tour! Right web to anchorLeft -> mid-air transfer to Left web on anchorCenter!
          const a = clamp((t - 0.85) / 2.30);
          evalCurve(tourOutPts, blend(a), position);
          if (a < 0.56) {
            const sa = a / 0.56;
            mixPose(pose, perch, reachRight, blend(sa / 0.45));
            pitch = -0.44 * Math.sin(Math.PI * sa);
            yaw += 0.48 * Math.sin(Math.PI * sa);
            silkRAmt = blend(sa / 0.18) * (1 - blend((sa - 0.84) / 0.16));
            silkRShoot = blend(sa / 0.16);
            silkRAnchor = anchorLeft;
          } else {
            // Mid-air hand-to-hand transfer onto Left web anchored at center room!
            const sb = (a - 0.56) / 0.44;
            mixPose(pose, reachRight, reachLeft, blend(sb / 0.45));
            pitch = -0.34 * Math.sin(Math.PI * sb);
            yaw += -0.35 * Math.sin(Math.PI * sb);
            silkLAmt = blend(sb / 0.18);
            silkLShoot = blend(sb / 0.18);
            silkLAnchor = anchorCenter;
          }
          onShelf = 1 - blend(a / 0.14);
          triggerAt(t, 0.90, camera, 'thwip');
          triggerAt(t, 1.55, camera, 'air');
          triggerAt(t, 2.15, camera, 'thwip');
        } else if (t < 4.95) {
          // Hangs completely UPSIDE-DOWN in center room right toward the viewer, winks & waves!
          const a = clamp((t - 3.15) / 1.80);
          const turn = blend(a / 0.24) * (1 - blend((a - 0.76) / 0.24));
          const emphasis = blend((a - 0.18) / 0.14) * (1 - blend((a - 0.76) / 0.16));
          position.copy(tourOutPts.at(-1)!).addScaledVector(up, -0.11 * Math.sin(Math.PI * a) ** 2);
          position.x += Math.sin(a * Math.PI * 2) * 0.06 * emphasis;
          mixPose(pose, reachLeft, inverted, turn);
          // Swap gripping hand to left hand (side 1) while right hand (side 0) waves enthusiastically!
          roll = -Math.PI * turn;
          yaw += startYaw * 0.55 * turn;
          pose.hands[0].y += 0.16 * emphasis;
          pose.hands[0].x -= 0.12 * emphasis;
          pose.gesture = 0.58 * Math.sin((a - 0.20) * 32) * emphasis;
          pose.eyes = [lerp(1, 0.10, emphasis), lerp(1, 1.14, emphasis)];
          silkLAmt = 1;
          silkLAnchor = anchorCenter;
          onShelf = 0;
        } else if (t < 6.28) {
          // Fires Right web back to shelf anchor -> zips home with a clean front-tuck somersault!
          const a = clamp((t - 4.95) / 1.33);
          evalCurve(tourBackPts, blend(a), position);
          if (a < 0.52) {
            const sa = a / 0.52;
            mixPose(pose, reachLeft, reachRight, blend(sa));
            silkLAmt = 1 - blend(sa / 0.24);
            silkLAnchor = anchorCenter;
            silkRAmt = blend(sa / 0.22);
            silkRShoot = blend(sa / 0.22);
            silkRAnchor = anchorHome;
            pitch = 0.26 * Math.sin(Math.PI * sa);
          } else {
            const fa = (a - 0.52) / 0.48;
            mixPose(pose, reachRight, landing, blend(fa));
            pitch = Math.PI * 2 * blend(fa);
            silkRAmt = 1 - blend(fa / 0.28);
            silkRAnchor = anchorHome;
          }
          onShelf = 0;
          triggerAt(t, 5.02, camera, 'thwip');
          triggerAt(t, 5.45, camera, 'air');
        } else {
          // Heavy 3-point Superhero Landing + shelf dust burst -> freezes like plastic!
          const a = clamp((t - 6.28) / (totalDur - 6.28));
          const comp = 0.20 * Math.sin(Math.PI * clamp(a / 0.42)) * Math.exp(-1.6 * a);
          position.y -= comp * scale;
          mixPose(pose, landing, perch, blend((a - 0.18) / 0.82));
          pose.feet.forEach((f) => { f.y += comp; });
          pose.hands[0].y += comp * (1 - blend(a));
          landingPuffP = clamp(a / 0.65);
          onShelf = 1;
          triggerAt(t, 6.28, camera, 'contact');
        }
      } else if (variant === 1) {
        // ==================== ROUTINE 1: JAMMED SHOOTER -> DOUBLE-WEB SLINGSHOT CHAOS ====================
        if (t < 0.82) {
          // Stands up confidently on shelf and strikes dramatic "thwip!" wrist pose -> *pfft*!
          const a = blend(t / 0.52);
          mixPose(pose, perch, standAim, a);
          position.y += 0.25 * scale * a;
          pose.head.y += startYaw * 0.4 * a;
          if (t > 0.52) {
            const flick = Math.sin(clamp((t - 0.52) / 0.26) * Math.PI);
            pose.hands[0].y += 0.09 * flick;
            pose.eyes = [1 + 0.12 * flick, 1 + 0.12 * flick];
          }
          triggerAt(t, 0.58, camera, 'sputter');
        } else if (t < 2.08) {
          // Confused squint, furiously shaking wrist & smacking web-shooter like a dead TV remote!
          const a = clamp((t - 0.82) / 1.26);
          const env = blend(a / 0.20) * (1 - blend((a - 0.84) / 0.16));
          mixPose(pose, standAim, inspectWrist, env);
          position.y += 0.21 * scale;
          const shake = Math.sin((t - 0.90) * 36) * env;
          pose.hands[0].x += 0.068 * shake;
          pose.hands[0].y += 0.058 * Math.cos((t - 0.90) * 36) * env;
          const tap = Math.max(0, Math.sin((t - 1.12) * 15)) * env;
          pose.hands[1].x -= 0.075 * tap;
          pose.hands[1].y += 0.055 * tap;
          pose.head.z += 0.14 * Math.sin(t * 7) * env;
          pose.eyes = [lerp(1, 0.26, env), lerp(1, 0.50, env)];
          triggerAt(t, 1.34, camera, 'sputter');
        } else if (t < 4.95) {
          // BOTH WEB-SHOOTERS FIRE AT ONCE -> DOUBLE-WEB V-SLINGSHOT LAUNCH ACROSS THE ROOM!!
          const a = clamp((t - 2.08) / 2.87);
          const launch = blend(clamp((a - 0.08) / 0.34));
          const bounce = Math.sin(clamp((a - 0.36) / 0.64) * Math.PI * 2.2) * Math.exp(-1.4 * Math.max(0, a - 0.36));
          // Slingshots out straight to the center between anchorLeft & anchorRight!
          const midSpot = v(shelf.x + 0.08, 1.94, shelf.z - 1.48);
          position.lerpVectors(home, midSpot, launch);
          position.y += 0.21 * scale * (1 - launch) - 0.22 * Math.sin(Math.PI * launch) + 0.22 * bounce;
          position.z -= 0.18 * bounce;

          const flipT = blend(clamp((a - 0.42) / 0.24)) * (1 - blend(clamp((a - 0.78) / 0.22)));
          mixPose(pose, doubleReach, inverted, flipT * 0.65);
          // Panicked kicking legs & WIDE-OPEN shocked eyes!
          const kick = Math.sin(t * 24) * (1 - flipT * 0.4) * 0.16;
          pose.feet[0].z += kick;
          pose.feet[1].z -= kick;
          pose.eyes = [1.28, 1.28];
          pitch = -0.45 * Math.sin(Math.PI * launch) + 0.30 * bounce;
          roll = Math.PI * flipT + 0.18 * Math.sin(t * 14) * (1 - flipT);

          // BOTH webs attached simultaneously to opposite ceiling anchors in an open V-slingshot!
          const shootDual = blend(a / 0.09);
          const fadeDual = 1 - blend((a - 0.88) / 0.12);
          silkRAmt = shootDual * fadeDual;
          silkRShoot = shootDual;
          silkRAnchor = anchorLeft;
          silkLAmt = shootDual * fadeDual;
          silkLShoot = shootDual;
          silkLAnchor = anchorRight;
          onShelf = 1 - launch;
          triggerAt(t, 2.12, camera, 'thwip');
          triggerAt(t, 2.24, camera, 'slingshot');
          triggerAt(t, 3.10, camera, 'air');
        } else if (t < 6.32) {
          // Releases both webs -> slick double-backflip parabolic recovery right onto the shelf!
          const a = clamp((t - 4.95) / 1.37);
          const midSpot = v(shelf.x + 0.08, 1.94, shelf.z - 1.48);
          position.lerpVectors(midSpot, home, blend(a));
          position.y += 0.56 * Math.sin(Math.PI * a);
          mixPose(pose, doubleReach, landing, blend(a));
          pitch = -Math.PI * 2 * blend(a);
          onShelf = 0;
          triggerAt(t, 5.20, camera, 'air');
        } else {
          // Lands cleanly + dust puff -> casually dusts off shoulder ("Totally meant to do that.")!
          const a = clamp((t - 6.32) / (totalDur - 6.32));
          const comp = 0.18 * Math.sin(Math.PI * clamp(a / 0.30)) * Math.exp(-1.5 * a);
          position.y -= comp * scale;
          mixPose(pose, landing, perch, blend(a));
          pose.feet.forEach((f) => { f.y += comp; });
          const brush = Math.sin(clamp((a - 0.14) / 0.54) * Math.PI);
          pose.hands[1].x -= 0.16 * brush;
          pose.hands[1].y += 0.38 * brush + 0.045 * Math.sin(t * 28) * brush;
          pose.head.y += startYaw * 0.6 * brush;
          pose.eyes = [lerp(1, 0.52, brush), lerp(1, 1.06, brush)];
          landingPuffP = clamp(a / 0.45);
          onShelf = 1;
          triggerAt(t, 6.32, camera, 'contact');
        }
      } else if (variant === 2) {
        // ==================== ROUTINE 2: WALL-CRAWL STEALTH OPS & MISSION-IMPOSSIBLE RAPPEL ====================
        if (t < 1.00) {
          // Spider-Sense bolts flare + suspicious narrow squint peering down toward Zuckerwatte
          const a = clamp(t / 1.00);
          const env = Math.sin(a * Math.PI);
          mixPose(pose, perch, peerDown, blend(a / 0.38) * (1 - blend((a - 0.80) / 0.20)));
          pose.head.y += Math.sin(a * Math.PI * 2.2) * 0.36 * env;
          pose.eyes = [0.28, 0.28];
          senseIntensity = a < 0.65 ? Math.sin(clamp(a / 0.65) * Math.PI) : 0;
          triggerAt(t, 0.06, camera, 'sense');
        } else if (t < 1.48) {
          // Agile sideways hop directly onto the bare plaster wall above the shelf & books!
          const a = clamp((t - 1.00) / 0.48);
          position.lerpVectors(home, wallStart, blend(a));
          position.y += 0.14 * Math.sin(Math.PI * a);
          position.z -= 0.10 * Math.sin(Math.PI * a);
          mixPose(pose, peerDown, wallCrawlBase, blend(a));
          // Rotate body flat against the plaster wall (chest hugging +Z wall, head angled up-left!)
          yaw = lerp(Math.PI, 0, blend(a));
          roll = lerp(0, -0.52, blend(a));
          onShelf = 1 - blend(a / 0.30);
          triggerAt(t, 1.42, camera, 'wall');
        } else if (t < 2.65) {
          // REAL 3-STEP SPIDER WALL-CRAWL horizontally across the plaster wall!
          const a = clamp((t - 1.48) / 1.17);
          position.lerpVectors(wallStart, wallEnd, a);
          const stride = Math.sin(a * Math.PI * 6);
          const liftBob = Math.abs(stride) * 0.018;
          position.y += liftBob;
          mixPose(pose, wallCrawlBase, wallCrawlBase, 1);
          // Alternating diagonal spider climbing limbs!
          pose.hands[0].y += 0.14 * stride;
          pose.hands[1].y -= 0.14 * stride;
          pose.feet[0].y -= 0.12 * stride;
          pose.feet[1].y += 0.12 * stride;
          pose.twist = 0.16 * stride;
          pose.head.y = -0.35; // peeking back over his shoulder at the room!
          yaw = 0;
          roll = -0.52 + 0.08 * stride;
          onShelf = 0;
          triggerAt(t, 1.78, camera, 'wall');
          triggerAt(t, 2.18, camera, 'wall');
        } else if (t < 5.05) {
          // Pushes off wall -> shoots vertical silk to anchorCenter -> Mission-Impossible upside-down rappel drop!
          const a = clamp((t - 2.65) / 2.40);
          const topDrop = v(anchorCenter.x, 2.42, anchorCenter.z);
          const botDrop = v(anchorCenter.x, 1.66, anchorCenter.z);
          if (a < 0.30) {
            const sa = a / 0.30;
            position.lerpVectors(wallEnd, topDrop, blend(sa));
            position.y += 0.16 * Math.sin(Math.PI * sa);
            mixPose(pose, wallCrawlBase, reachRight, blend(sa));
            yaw = lerp(0, Math.PI, blend(sa));
            roll = lerp(-0.52, Math.PI, blend(sa));
            silkRAmt = blend(sa / 0.35);
            silkRShoot = blend(sa / 0.35);
            silkRAnchor = anchorCenter;
          } else {
            // Smooth vertical rappel straight down with elastic yo-yo bounce & guilty wide-eyed wave!
            const da = (a - 0.30) / 0.70;
            const drop = blend(clamp(da / 0.36));
            const bounce = Math.sin(clamp((da - 0.32) / 0.40) * Math.PI * 1.5) * Math.exp(-2.2 * Math.max(0, da - 0.32)) * 0.09;
            position.lerpVectors(topDrop, botDrop, drop);
            position.y += bounce;
            mixPose(pose, reachRight, inverted, blend(clamp(da / 0.24)));
            roll = Math.PI;
            yaw = Math.PI + startYaw * 0.45 * drop;
            // Startled wide eyes + tiny guilty wave!
            const caught = blend(clamp((da - 0.25) / 0.16));
            pose.eyes = [lerp(0.32, 1.24, caught), lerp(0.32, 1.24, caught)];
            pose.head.z -= 0.22 * caught;
            pose.gesture = 0.42 * Math.sin(da * 26) * caught;
            silkRAmt = 1;
            silkRAnchor = anchorCenter;
          }
          onShelf = 0;
          triggerAt(t, 2.72, camera, 'thwip');
          triggerAt(t, 3.65, camera, 'pop');
        } else if (t < 6.48) {
          // Rapid vertical corkscrew reel-up & swoop straight back onto the shelf!
          const a = clamp((t - 5.05) / 1.43);
          const botDrop = v(anchorCenter.x, 1.66, anchorCenter.z);
          position.lerpVectors(botDrop, home, blend(a));
          position.y += 0.36 * Math.sin(Math.PI * a);
          mixPose(pose, inverted, landing, blend(a));
          roll = Math.PI * (1 - blend(a / 0.65));
          yaw = Math.PI + Math.PI * 2 * blend(a); // slick 360° corkscrew spin!
          silkRAmt = 1 - blend((a - 0.45) / 0.35);
          silkRAnchor = a < 0.45 ? anchorCenter : anchorHome;
          onShelf = 0;
          triggerAt(t, 5.15, camera, 'air');
        } else {
          // Quiet stealth superhero landing + dust puff -> instant statue freeze!
          const a = clamp((t - 6.48) / (totalDur - 6.48));
          const comp = 0.17 * Math.sin(Math.PI * clamp(a / 0.45)) * Math.exp(-1.5 * a);
          position.y -= comp * scale;
          mixPose(pose, landing, perch, blend((a - 0.15) / 0.85));
          pose.feet.forEach((f) => { f.y += comp; });
          landingPuffP = clamp(a / 0.60);
          onShelf = 1;
          triggerAt(t, 6.48, camera, 'contact');
        }
      } else {
        // ==================== ROUTINE 3: FIGURE-8 DUAL-WEB SWING + SPIDER-VERSE SLOW-MO HERO FREEZE ====================
        if (t < 0.80) {
          // Cheeky one-eye wink & coiled spring crouch ("3.40 m ceiling. Watch this.")
          const a = clamp(t / 0.80);
          const coil = Math.sin(a * Math.PI);
          mixPose(pose, perch, landing, coil * 0.35);
          position.y -= coil * 0.024;
          pose.feet.forEach((f) => { f.y += (coil * 0.024) / scale; });
          pose.head.y += startYaw * coil;
          pose.eyes = [1.08, lerp(1, 0.08, coil)];
          triggerAt(t, 0.12, camera, 'pop');
        } else if (t < 2.85) {
          // Explosive Figure-8 dual-web room swing (anchorRight -> 360° barrel roll -> anchorLeft)!
          const a = clamp((t - 0.80) / 2.05);
          evalCurve(fig8Pts, blend(a), position);
          if (a < 0.54) {
            const sa = a / 0.54;
            mixPose(pose, perch, reachRight, blend(sa / 0.40));
            pitch = -0.46 * Math.sin(Math.PI * sa);
            roll = Math.PI * 2 * blend(clamp((sa - 0.25) / 0.68)); // full mid-swing barrel roll!
            silkRAmt = blend(sa / 0.18) * (1 - blend((sa - 0.82) / 0.18));
            silkRShoot = blend(sa / 0.16);
            silkRAnchor = anchorRight;
          } else {
            const sb = (a - 0.54) / 0.46;
            mixPose(pose, reachLeft, heroFreeze, blend(sb));
            pitch = -0.28 * Math.sin(Math.PI * sb);
            yaw += 0.38 * Math.sin(Math.PI * sb);
            silkRAmt = blend(sb / 0.20);
            silkRShoot = blend(sb / 0.20);
            silkRAnchor = anchorLeft;
          }
          onShelf = 1 - blend(a / 0.14);
          triggerAt(t, 0.86, camera, 'thwip');
          triggerAt(t, 1.50, camera, 'air');
          triggerAt(t, 1.92, camera, 'thwip');
        } else if (t < 4.55) {
          // SPIDER-VERSE SLOW-MO HERO FREEZE suspended cleanly by his raised right hand!
          const a = clamp((t - 2.85) / 1.70);
          const drift = Math.sin(a * Math.PI);
          position.copy(fig8Pts.at(-1)!);
          position.x -= 0.08 * a;
          position.y += 0.04 * drift;
          mixPose(pose, heroFreeze, heroFreeze, 1);
          pose.head.y += startYaw * 0.45 * drift;
          pose.gesture = 0.25 * Math.sin(a * Math.PI * 2);
          yaw = Math.PI + 0.28 + 0.14 * drift;
          roll = -0.22 * drift;
          silkRAmt = 1;
          silkRAnchor = anchorLeft;
          onShelf = 0;
        } else if (t < 6.18) {
          // Whip-arc back to the oak shelf with a tucked flip!
          const a = clamp((t - 4.55) / 1.63);
          evalCurve(fig8BackPts, blend(a), position);
          if (a < 0.48) {
            const sa = a / 0.48;
            mixPose(pose, heroFreeze, reachLeft, blend(sa));
            silkRAmt = 1 - blend(sa / 0.26);
            silkRAnchor = anchorLeft;
            silkLAmt = blend(sa / 0.24);
            silkLShoot = blend(sa / 0.24);
            silkLAnchor = anchorHome;
          } else {
            const fa = (a - 0.48) / 0.52;
            mixPose(pose, reachLeft, landing, blend(fa));
            pitch = Math.PI * 2 * blend(fa);
            silkLAmt = 1 - blend(fa / 0.26);
            silkLAnchor = anchorHome;
          }
          onShelf = 0;
          triggerAt(t, 4.62, camera, 'thwip');
          triggerAt(t, 5.10, camera, 'air');
        } else {
          // Earth-shaking 3-point Superhero Landing + dust burst ("Nailed it.") -> freezes!
          const a = clamp((t - 6.18) / (totalDur - 6.18));
          const comp = 0.22 * Math.sin(Math.PI * clamp(a / 0.40)) * Math.exp(-1.5 * a);
          position.y -= comp * scale;
          mixPose(pose, landing, perch, blend((a - 0.24) / 0.76));
          pose.feet.forEach((f) => { f.y += comp; });
          pose.hands[0].y += comp * (1 - blend(a));
          landingPuffP = clamp(a / 0.62);
          onShelf = 1;
          triggerAt(t, 6.18, camera, 'contact');
        }
      }

      rig.setShelfShadow(onShelf);
      rig.root.position.copy(position);
      rig.root.rotation.set(pitch, yaw, roll, 'YXZ');

      // Bias gripping wrist(s) slightly toward their active ceiling anchor before IK solve
      if (silkRAmt > 0 || silkLAmt > 0) {
        rig.root.updateMatrixWorld(true);
        if (silkRAmt > 0) {
          scratch.copy(silkRAnchor);
          rig.stage.worldToLocal(scratch);
          scratch.sub(pose.hands[0]).normalize().multiplyScalar(0.11);
          pose.hands[0].addScaledVector(scratch, silkRAmt);
        }
        if (silkLAmt > 0) {
          scratch.copy(silkLAnchor);
          rig.stage.worldToLocal(scratch);
          scratch.sub(pose.hands[1]).normalize().multiplyScalar(0.11);
          pose.hands[1].addScaledVector(scratch, silkLAmt);
        }
      }

      rig.pose(pose);

      // Update BOTH web silk lines & ceiling web-splats!
      silkR.mesh.visible = silkRAmt > 0.005;
      if (silkR.mesh.visible) {
        rig.grip(handR, 0);
        silkR.update(handR, silkRAnchor, camera, silkRAmt, silkRShoot);
      }
      silkL.mesh.visible = silkLAmt > 0.005;
      if (silkL.mesh.visible) {
        rig.grip(handL, 1);
        silkL.update(handL, silkLAnchor, camera, silkLAmt, silkLShoot);
      }

      // Update Spider-Sense comic lightning bolts & superhero landing dust burst!
      rig.headCenterWorld(headC);
      fx.updateSense(headC, camera, senseIntensity, t);
      fx.updateLandingPuff(shelf, landingPuffP);

      previous = t;
      shadowInterval += dt;
      if (shadowInterval < 0.08) return false;
      shadowInterval = 0;
      return true;
    },
    reset,
    dispose() {
      rig.dispose();
      silkR.dispose();
      silkL.dispose();
      fx.dispose();
    },
    debug() {
      return {
        elapsed,
        variant,
        active: busy,
        hovering: hoverBlend > 0.05,
        quip: activeQuip,
        position: rig.root.position.toArray(),
        rotation: rig.root.quaternion.toArray(),
        webR: silkR.mesh.visible,
        webL: silkL.mesh.visible,
        handR: rig.grip(v(), 0).toArray(),
        handL: rig.grip(v(), 1).toArray(),
        anchor: anchorHome.toArray(),
      };
    },
  };
}
