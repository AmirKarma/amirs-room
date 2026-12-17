import type { LiliAction } from '../components/illustrations/LiliCat';
import type { CatTrickId } from '../features/cat/catPersonality';
import type { LiliReaction } from './liliSocialBehavior';
import { ZuckerwatteAmbientMotion } from './zuckerwatteAmbientMotion';
import { JUMP_FRONT_CONTACT, JUMP_HIND_CONTACT, JUMP_RELEASE } from './zuckerwatteJump';
import { applyZuckerwatteSleepingShape, type SleepPosture } from './zuckerwatteSleep';

export type LiliAnimState =
  | 'sit'
  | 'stand'
  | 'lie'
  | 'sleep'
  | 'settle_sleep'
  | 'wake_rise'
  | 'wake_stretch'
  | 'yawn'
  | 'groom'
  | 'sniff'
  | 'scratch'
  | 'walk'
  | 'jump';

export const WAKE_STRETCH_DURATION = 3.55;
export const SETTLE_SLEEP_DURATION = 3.5;

export interface Vec3Angles {
  x: number;
  y: number;
  z: number;
}

export interface LegAngles {
  upperZ: number;
  upperX: number;
  upperY: number;
  midZ: number;
  pawZ: number;
}

/** Complete evaluated skeletal + facial pose for one animation frame */
export interface LiliPose {
  // Root pelvis offset & orientation (in Lili's local frame, y=0 is resting surface)
  pelvisPosY: number;
  pelvisPosX: number;
  pelvisPosZ: number;
  pelvisRot: Vec3Angles;
  seatedWeight: number;
  restingWeight: number;
  sleepRoll: number;
  sleepContact: number;
  sleepOffset: number;
  sleepPaws: [Vec3Angles, Vec3Angles, Vec3Angles, Vec3Angles];
  walkWeight: number;
  standWeight: number;
  pivotWeight: number;
  stretchWeight: number;
  jumpFrontContact: number;
  jumpHindContact: number;
  groomLeft: number;
  groomRight: number;
  cheekWipe: number;
  scratch: number;
  scratchStroke: number;

  // Spine & head chain
  spineMidRot: Vec3Angles;
  chestRot: Vec3Angles;
  neckRot: Vec3Angles;
  headRot: Vec3Angles;

  // Four legs
  frontL: LegAngles;
  frontR: LegAngles;
  hindL: LegAngles;
  hindR: LegAngles;

  // 6 tail bone rotations
  tailY: [number, number, number, number, number, number];
  tailZ: [number, number, number, number, number, number];

  // Facial rig
  jawOpen: number;       // 0 = closed, 1 = full yawn
  tongueOut: number;     // 0 = tucked, 1 = visible curl / lick
  gazeYaw: number;
  gazePitch: number;
  eyeYaw: number;
  eyePitch: number;
  eyeClosed: number;     // 0 = open, 1 = fully closed
  earLRot: Vec3Angles;
  earRRot: Vec3Angles;

  // Breathing chest expansion
  breathScaleY: number;
  breathScaleZ: number;
}

function createNeutralPose(): LiliPose {
  return {
    pelvisPosY: 0.135,
    pelvisPosX: 0,
    pelvisPosZ: 0,
    pelvisRot: { x: 0, y: 0, z: 0 },
    seatedWeight: 0,
    restingWeight: 0,
    sleepRoll: 0,
    sleepContact: 0,
    sleepOffset: 0,
    sleepPaws: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
    walkWeight: 0,
    standWeight: 0,
    pivotWeight: 0,
    stretchWeight: 0,
    jumpFrontContact: 0,
    jumpHindContact: 0,
    groomLeft: 0,
    groomRight: 0,
    cheekWipe: 0,
    scratch: 0,
    scratchStroke: 0,
    spineMidRot: { x: 0, y: 0, z: 0 },
    chestRot: { x: 0, y: 0, z: 0 },
    neckRot: { x: 0, y: 0, z: 0 },
    headRot: { x: 0, y: 0, z: 0 },
    frontL: { upperZ: 0, upperX: 0, upperY: 0, midZ: 0, pawZ: 0 },
    frontR: { upperZ: 0, upperX: 0, upperY: 0, midZ: 0, pawZ: 0 },
    hindL: { upperZ: 0, upperX: 0, upperY: 0, midZ: 0, pawZ: 0 },
    hindR: { upperZ: 0, upperX: 0, upperY: 0, midZ: 0, pawZ: 0 },
    tailY: [0, 0, 0, 0, 0, 0],
    tailZ: [-0.24, -0.18, -0.08, 0.06, 0.14, 0.16],
    jawOpen: 0,
    tongueOut: 0,
    gazeYaw: 0,
    gazePitch: 0,
    eyeYaw: 0,
    eyePitch: 0,
    eyeClosed: 0,
    earLRot: { x: 0.24, y: -0.22, z: -0.06 },
    earRRot: { x: -0.24, y: 0.22, z: -0.06 },
    breathScaleY: 1,
    breathScaleZ: 1,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(out: Vec3Angles, target: Vec3Angles, t: number): void {
  out.x = lerp(out.x, target.x, t);
  out.y = lerp(out.y, target.y, t);
  out.z = lerp(out.z, target.z, t);
}

function lerpLeg(out: LegAngles, target: LegAngles, t: number): void {
  out.upperZ = lerp(out.upperZ, target.upperZ, t);
  out.upperX = lerp(out.upperX, target.upperX, t);
  out.upperY = lerp(out.upperY, target.upperY, t);
  out.midZ = lerp(out.midZ, target.midZ, t);
  out.pawZ = lerp(out.pawZ, target.pawZ, t);
}

function blendPoseInPlace(current: LiliPose, target: LiliPose, alpha: number): void {
  current.pelvisPosY = lerp(current.pelvisPosY, target.pelvisPosY, alpha);
  current.pelvisPosX = lerp(current.pelvisPosX, target.pelvisPosX, alpha);
  current.pelvisPosZ = lerp(current.pelvisPosZ, target.pelvisPosZ, alpha);
  lerpVec3(current.pelvisRot, target.pelvisRot, alpha);
  current.seatedWeight = lerp(current.seatedWeight, target.seatedWeight, alpha);
  current.restingWeight = lerp(current.restingWeight, target.restingWeight, alpha);
  current.sleepRoll = lerp(current.sleepRoll, target.sleepRoll, alpha);
  current.sleepOffset = lerp(current.sleepOffset, target.sleepOffset, alpha);
  // Inactive poses have no foot goals. The constraint weight, not a drift toward the origin, fades them out.
  if (target.sleepContact > .001) {
    const pawBlend = current.sleepContact <= .001 ? 1 : alpha;
    for (let i = 0; i < current.sleepPaws.length; i++) lerpVec3(current.sleepPaws[i], target.sleepPaws[i], pawBlend);
  }
  current.sleepContact = lerp(current.sleepContact, target.sleepContact, alpha);
  current.walkWeight = lerp(current.walkWeight, target.walkWeight, alpha);
  current.standWeight = lerp(current.standWeight, target.standWeight, alpha);
  current.pivotWeight = lerp(current.pivotWeight, target.pivotWeight, alpha);
  current.stretchWeight = lerp(current.stretchWeight, target.stretchWeight, alpha);
  current.jumpFrontContact = lerp(current.jumpFrontContact, target.jumpFrontContact, alpha);
  current.jumpHindContact = lerp(current.jumpHindContact, target.jumpHindContact, alpha);
  current.groomLeft = lerp(current.groomLeft, target.groomLeft, alpha);
  current.groomRight = lerp(current.groomRight, target.groomRight, alpha);
  current.cheekWipe = lerp(current.cheekWipe, target.cheekWipe, alpha);
  current.scratch = lerp(current.scratch, target.scratch, alpha);
  current.scratchStroke = lerp(current.scratchStroke, target.scratchStroke, alpha);
  lerpVec3(current.spineMidRot, target.spineMidRot, alpha);
  lerpVec3(current.chestRot, target.chestRot, alpha);
  lerpVec3(current.neckRot, target.neckRot, alpha);
  lerpVec3(current.headRot, target.headRot, alpha);
  lerpLeg(current.frontL, target.frontL, alpha);
  lerpLeg(current.frontR, target.frontR, alpha);
  lerpLeg(current.hindL, target.hindL, alpha);
  lerpLeg(current.hindR, target.hindR, alpha);
  for (let i = 0; i < 6; i++) {
    current.tailY[i] = lerp(current.tailY[i], target.tailY[i], alpha);
    current.tailZ[i] = lerp(current.tailZ[i], target.tailZ[i], alpha);
  }
  current.jawOpen = lerp(current.jawOpen, target.jawOpen, alpha);
  current.tongueOut = lerp(current.tongueOut, target.tongueOut, alpha);
  current.gazeYaw = lerp(current.gazeYaw, target.gazeYaw, alpha);
  current.gazePitch = lerp(current.gazePitch, target.gazePitch, alpha);
  current.eyeYaw = lerp(current.eyeYaw, target.eyeYaw, alpha);
  current.eyePitch = lerp(current.eyePitch, target.eyePitch, alpha);
  current.eyeClosed = lerp(current.eyeClosed, target.eyeClosed, alpha);
  lerpVec3(current.earLRot, target.earLRot, alpha);
  lerpVec3(current.earRRot, target.earRRot, alpha);
  current.breathScaleY = lerp(current.breathScaleY, target.breathScaleY, alpha);
  current.breathScaleZ = lerp(current.breathScaleZ, target.breathScaleZ, alpha);
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Deterministic pseudo-random helper in [0, 1) for natural organic variation */
function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Reusable feline animation state machine for Lili 3D.
 * Decoupled from room navigation and AI behavior so Step 3 can command states directly.
 */
export class LiliAnimationStateMachine {
  private _state: LiliAnimState = 'lie';
  private _returnState: LiliAnimState = 'lie';
  private _stateTime = 0;
  private _sleepPosture: SleepPosture = 'curled';
  private _previousSleepPosture: SleepPosture = 'curled';
  private _sleepShiftTime = 9;
  private readonly _sleepPose = createNeutralPose();
  private _beforeSleep: 'stand' | 'sit' | 'lie' = 'lie';
  private readonly _sleepEntry = createNeutralPose();
  private _eyesAlreadyClosed = false;
  private _totalTime = 0;
  private _blendDuration = 0.42;
  private _walkSpeed = 0;
  private _gaitSpeed = 0;
  private _turnRate = 0;
  private _wake = 0;
  private _walkPhase = 0;
  private _jumpProgress = 0; // 0..1 across full 5-phase feline jump
  private _jumpPitch = 0;    // trajectory tangent pitch in radians during airborne phase
  private _action: LiliAction = 'idle';
  private socialReaction?: LiliReaction;
  private readonly ambient = new ZuckerwatteAmbientMotion();
  private _variationSeed = 1;
  private _groomSide: 1 | -1 = 1; // 1 = left paw, -1 = right paw

  // Blinking is independent of head and ear movement.
  private _blinkTimer = 2.8;
  private _blinkElapsed = 0;
  private _blinkDuration = 0.16;
  private _isSlowBlink = false;
  private _trick: CatTrickId | null = null;
  private _trickTime = 0;
  private _boopTime = 0;
  private _laserYaw = 0;
  private _laserDist = 0.6;
  private readonly _currentPose: LiliPose = createNeutralPose();
  private readonly _targetPose: LiliPose = createNeutralPose();
  private readonly _filteredPose: LiliPose = createNeutralPose();
  private readonly _transitionStart: LiliPose = createNeutralPose();
  private readonly _previousPose: LiliPose = createNeutralPose();
  private readonly _outgoingPrevious: LiliPose = createNeutralPose();
  private _lastPoseDt = 1 / 60;
  private _outgoingPoseDt = 1 / 60;

  /** Calibrated to the stance distance of the authored rig at room scale. */
  public readonly strideLength = 0.25;

  constructor() {
    this.evaluateStatePose(this._state, 0, false);
    blendPoseInPlace(this._currentPose, this._targetPose, 1);
    blendPoseInPlace(this._filteredPose, this._currentPose, 1);
    blendPoseInPlace(this._transitionStart, this._currentPose, 1);
    blendPoseInPlace(this._previousPose, this._currentPose, 1);
  }

  public get state(): LiliAnimState {
    return this._state;
  }

  public get stateTime(): number {
    return this._stateTime;
  }

  public get sleepPosture(): SleepPosture {
    return this._sleepPosture;
  }

  public setSleepPosture(posture: SleepPosture): void {
    if (posture === this._sleepPosture) return;
    this._previousSleepPosture = this._sleepPosture;
    this._sleepPosture = posture;
    this._sleepShiftTime = this._state === 'sleep' ? 0 : 9;
  }

  public get walkPhase(): number {
    return this._walkPhase;
  }

  public setMotionContext(turnRate: number, watchingWindow: boolean, waking: number, routeYaw?: number): void {
    this._turnRate = turnRate;
    this._wake = waking;
    this.ambient.setWindowWatching(watchingWindow);
    this.ambient.setRouteDirection(routeYaw);
  }

  public noticeSound(yaw: number): void {
    this.ambient.noticeSound(yaw);
  }

  public setWalkSpeed(metersPerSec: number): void {
    this._walkSpeed = Math.max(0, Math.min(0.65, metersPerSec));
  }

  /** Updates normalized jump progress (0..1) and airborne trajectory pitch (radians) from navigation */
  public setJumpPhase(progress: number, trajectoryPitch: number): void {
    this._jumpProgress = Math.max(0, Math.min(1, progress));
    this._jumpPitch = Math.max(-0.72, Math.min(0.72, trajectoryPitch));
  }

  public setSocialReaction(reaction: LiliReaction): void {
    this.socialReaction = reaction;
  }

  public setInteractionAction(action: LiliAction): void {
    if (this._action === action || this._state === 'jump') return;
    this._action = action;
    if (action === 'feed' || action === 'play' || action === 'laser' || action === 'trick') {
      // Wake smoothly into sitting/ready posture when the visitor explicitly interacts with Zuckerwatte
      if (action === 'laser') {
        if (this._state !== 'walk') this.setState('stand', { blendDuration: 0.34 });
      } else {
        this.setState('sit', { blendDuration: 0.42 });
      }
      return;
    }
    if (this._state === 'sleep' || this._state === 'settle_sleep') return;
    if (action === 'pet' && this._state === 'walk') {
      this.setState('sit', { blendDuration: 0.45 });
    }
  }

  public setTrick(trick: CatTrickId | null): void {
    if (this._trick === trick) return;
    this._trick = trick;
    this._trickTime = 0;
    if (trick && this._state !== 'jump') {
      this.setState(trick === 'zoomies' ? 'stand' : 'sit', { blendDuration: 0.34 });
    }
  }

  public get activeTrick(): CatTrickId | null {
    return this._trick;
  }

  public get trickTime(): number {
    return this._trickTime;
  }

  public triggerBoop(): void {
    this._boopTime = 0.95;
  }

  public setLaserAim(yawOffset: number, dist: number): void {
    this._laserYaw = Math.max(-1.1, Math.min(1.1, yawOffset));
    this._laserDist = Math.max(0.05, dist);
  }

  public setState(
    next: LiliAnimState,
    options?: { blendDuration?: number; returnState?: LiliAnimState }
  ): void {
    if (next === this._state) return;

    blendPoseInPlace(this._transitionStart, this._currentPose, 1);
    blendPoseInPlace(this._outgoingPrevious, this._previousPose, 1);
    this._outgoingPoseDt = this._lastPoseDt;
    blendPoseInPlace(this._filteredPose, this._currentPose, 1);

    if (next === 'settle_sleep') {
      this._beforeSleep = this._state === 'stand' ? 'stand' : this._state === 'lie' ? 'lie' : 'sit';
    }
    if (next === 'sleep') this._eyesAlreadyClosed = this._state === 'settle_sleep';
    if (next === 'yawn' || next === 'wake_rise' || next === 'wake_stretch' || next === 'sniff' || next === 'scratch') {
      this._returnState =
        options?.returnState ??
        (this._state === 'sleep' ? 'sit' : this._state === 'yawn' || this._state === 'wake_stretch' ? 'lie' : this._state);
    } else if (next === 'groom') {
      this._returnState = options?.returnState ?? 'sit';
      this._groomSide = hash01(this._variationSeed * 1.7 + this._totalTime) > 0.5 ? 1 : -1;
    }

    this.ambient.onPoseChange(this._state, next);
    this._state = next;
    this._stateTime = 0;
    this._variationSeed += 1;
    this._blendDuration = Math.max(0.15, options?.blendDuration ??
      (next === 'sleep' || next === 'wake_stretch' ? 0.65 : 0.42));
  }

  public update(dt: number, reduced: boolean): LiliPose {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    if (reduced && this._state !== 'jump') {
      if (this._state === 'settle_sleep') this.setState('sleep');
      const pose = this._state === 'walk' ? 'stand'
        : this._state === 'sit' || this._state === 'stand' || this._state === 'sleep' ? this._state : 'lie';
      this.evaluateStatePose(pose, 0, true);
      this._targetPose.breathScaleY = 1;
      this._targetPose.breathScaleZ = 1;
      this.applySocialReaction();
      blendPoseInPlace(this._currentPose, this._targetPose, 1);
      blendPoseInPlace(this._filteredPose, this._currentPose, 1);
      blendPoseInPlace(this._transitionStart, this._currentPose, 1);
      blendPoseInPlace(this._previousPose, this._currentPose, 1);
      blendPoseInPlace(this._outgoingPrevious, this._currentPose, 1);
      return this._currentPose;
    }

    this._sleepShiftTime += safeDt;
    this._totalTime += safeDt;
    this._stateTime += safeDt;
    if (this._trick) this._trickTime += safeDt;
    if (this._boopTime > 0) this._boopTime = Math.max(0, this._boopTime - safeDt);

    // Auto-complete one-shot animations smoothly back to their resting state
    if (this._state === 'settle_sleep' && this._stateTime >= SETTLE_SLEEP_DURATION) {
      this.setState('sleep', { blendDuration: .45 });
    } else if (this._state === 'wake_rise' && this._stateTime >= .9) {
      this.setState('stand', { blendDuration: .24 });
    } else if (this._state === 'wake_stretch' && this._stateTime >= WAKE_STRETCH_DURATION) {
      this.setState(this._returnState, { blendDuration: 0.6 });
    } else if (this._state === 'yawn' && this._stateTime >= 3.1) {
      this.setState(this._returnState, { blendDuration: 0.45 });
    } else if (this._state === 'scratch' && this._stateTime >= 3.25) {
      this.setState(this._returnState, { blendDuration: .45 });
    } else if (this._state === 'sniff' && this._stateTime >= 3.25) {
      this.setState(this._returnState, { blendDuration: .46 });
    } else if (this._state === 'groom' && this._stateTime >= 6.4) {
      this.setState(this._returnState, { blendDuration: 0.55 });
    }

    // Ground travel advances the gait. A short decaying follow-through overlaps the next pose.
    if (this._state === 'walk') this._gaitSpeed = this._walkSpeed;
    else this._gaitSpeed *= Math.exp(-safeDt * 10);
    this._walkPhase = (this._walkPhase + safeDt * this._gaitSpeed / this.strideLength) % 1;
    this.updateBlink(safeDt);

    // Evaluate target pose for the active state
    this.evaluateStatePose(this._state, this._stateTime, false);

    this.ambient.update(this._targetPose, this._state, safeDt, this._turnRate,
      this._action === 'idle' ? this.socialReaction?.lean ?? 0 : 1);
    this.applyFacialAndActionLayers();
    this.applySocialReaction();

    // A short filter softens procedural accents without delaying the gait by a large part of a stride.
    const response = this._state === 'walk' ? 36 : this._state === 'jump' ? 25 : 14;
    blendPoseInPlace(this._filteredPose, this._targetPose, 1 - Math.exp(-response * safeDt));
    const transition = smoothstep(0, this._blendDuration, this._stateTime);
    if (safeDt > 0) {
      blendPoseInPlace(this._previousPose, this._currentPose, 1);
      this._lastPoseDt = safeDt;
    }
    if (transition < 1) {
      blendPoseInPlace(this._currentPose, this._transitionStart, 1);
      // Carry a little outgoing velocity through the start of the crossfade.
      if (this._state !== 'settle_sleep') {
        const carry = Math.min(1.25, .038 * -Math.expm1(-this._stateTime / .038) / this._outgoingPoseDt);
        blendPoseInPlace(this._currentPose, this._outgoingPrevious, -carry);
      }
    }
    blendPoseInPlace(this._currentPose, this._filteredPose, transition);
    return this._currentPose;
  }

  private updateBlink(dt: number): void {
    // Natural blink & occasional affectionate feline slow blink (~30% of blinks)
    this._blinkTimer -= dt;
    if (this._blinkTimer <= 0 && this._blinkElapsed <= 0) {
      const r = hash01(this._totalTime * 3.1 + this._variationSeed);
      this._isSlowBlink = r < 0.32;
      this._blinkDuration = this._isSlowBlink ? 0.78 + r * 0.25 : 0.14 + r * 0.05;
      this._blinkElapsed = this._blinkDuration;
      this._blinkTimer = 3.2 + hash01(this._totalTime * 1.7 + 9.2) * 4.8;
    }
    if (this._blinkElapsed > 0) {
      this._blinkElapsed = Math.max(0, this._blinkElapsed - dt);
    }

  }

  private evaluateStatePose(state: LiliAnimState, st: number, reduced: boolean): void {
    const p = this._targetPose;
    const t = reduced ? 0 : this._totalTime;

    // Reset baseline
    p.seatedWeight = 0;
    p.restingWeight = 0;
    p.sleepRoll = 0;
    p.sleepOffset = 0;
    p.sleepContact = 0;
    p.walkWeight = 0;
    p.standWeight = 0;
    p.pivotWeight = 0;
    p.stretchWeight = 0;
    p.jumpFrontContact = 0;
    p.jumpHindContact = 0;
    p.groomLeft = 0;
    p.groomRight = 0;
    p.cheekWipe = 0;
    p.scratch = 0;
    p.scratchStroke = 0;
    p.pelvisPosX = 0;
    p.pelvisPosZ = 0;
    p.pelvisRot.x = 0; p.pelvisRot.y = 0; p.pelvisRot.z = 0;
    p.spineMidRot.x = 0; p.spineMidRot.y = 0; p.spineMidRot.z = 0;
    p.chestRot.x = 0; p.chestRot.y = 0; p.chestRot.z = 0;
    p.neckRot.x = 0; p.neckRot.y = 0; p.neckRot.z = 0;
    p.headRot.x = 0; p.headRot.y = 0; p.headRot.z = 0;
    p.jawOpen = 0;
    p.tongueOut = 0;
    p.gazeYaw = 0;
    p.gazePitch = 0;
    p.eyeYaw = 0;
    p.eyePitch = 0;
    p.eyeClosed = 0;
    p.earLRot.x = 0.24; p.earLRot.y = -0.22; p.earLRot.z = -0.06;
    p.earRRot.x = -0.24; p.earRRot.y = 0.22; p.earRRot.z = -0.06;

    if (state === 'wake_rise') {
      this.evaluateStatePose('stand', st, reduced);
      const old = this._transitionStart;
      const chest = smoothstep(.08, .68, st);
      const hips = smoothstep(.24, .83, st);
      blendPoseInPlace(p, old, 1 - chest);
      p.pelvisPosY = lerp(old.pelvisPosY, .135, hips);
      p.eyeClosed = old.eyeClosed * (1 - smoothstep(.02, .38, st));
      p.headRot.z += .14 * Math.sin(Math.PI * smoothstep(0, .66, st));
      p.jumpFrontContact = 1 - smoothstep(.54, .88, st);
      return;
    }

    if (state === 'sit') {
      p.seatedWeight = 1;
      // Poised feline sit: pelvis lowered to resting haunches, spine pitched gracefully up, front paws planted!
      p.pelvisPosY = 0.066;
      p.pelvisRot.z = 0.31;
      p.spineMidRot.z = 0.17;
      p.chestRot.z = -0.18;
      p.neckRot.z = -0.26;
      p.headRot.z = -0.22 + Math.sin(t * 0.42) * 0.025;
      p.headRot.y = Math.sin(t * 0.27) * 0.09;

      // Front legs planted firmly straight down onto surface (compensating for spine pitch ~0.50 rad)
      p.frontL = { upperZ: -0.44, upperX: -0.04, upperY: 0, midZ: 0.14, pawZ: -0.20 };
      p.frontR = { upperZ: -0.44, upperX: 0.04, upperY: 0, midZ: 0.14, pawZ: -0.20 };

      // Hind legs folded neatly beneath the haunches
      p.hindL = { upperZ: 0.85, upperX: 0.16, upperY: -0.14, midZ: -1.48, pawZ: 0.22 };
      p.hindR = { upperZ: 0.85, upperX: -0.16, upperY: 0.14, midZ: -1.48, pawZ: 0.22 };

      // Tail curved gently along the floor beside her right haunch with soft tip wave
      const w = Math.sin(t * 0.85);
      p.tailY = [0.28 + w * 0.04, 0.36 + w * 0.06, 0.34 + w * 0.08, 0.26 + w * 0.10, 0.18 + w * 0.12, 0.12 + w * 0.14];
      p.tailZ = [-0.28, -0.12, 0.04, 0.08, 0.12, 0.10];
      const transfer = reduced ? 0 : Math.sin(Math.PI * smoothstep(.02, .7, st));
      p.pelvisPosX -= .018 * transfer;
      p.chestRot.z -= .13 * transfer;
      p.headRot.z += .08 * transfer;
      p.jumpFrontContact = transfer;
      return;
    }

    if (state === 'lie') {
      p.restingWeight = 1;
      // Cozy sphinx / loaf resting pose (low belly on bed/armchair, front paws tucked forward, hind legs folded)
      p.pelvisPosY = 0.056;
      p.pelvisRot.z = 0.04;
      p.spineMidRot.z = 0.04;
      p.chestRot.z = 0.05;
      p.neckRot.z = 0.08;
      p.headRot.z = -0.18 + Math.sin(t * 0.38) * 0.02;
      p.headRot.y = Math.sin(t * 0.24) * 0.075;

      // Front forearms extended cozily forward on the bed
      p.frontL = { upperZ: 0.56, upperX: -0.06, upperY: 0.06, midZ: 0.72, pawZ: -1.25 };
      p.frontR = { upperZ: 0.56, upperX: 0.06, upperY: -0.06, midZ: 0.72, pawZ: -1.25 };

      // Hind thighs folded snugly alongside the flanks
      p.hindL = { upperZ: 0.92, upperX: 0.20, upperY: -0.18, midZ: -1.55, pawZ: 0.58 };
      p.hindR = { upperZ: 0.92, upperX: -0.20, upperY: 0.18, midZ: -1.55, pawZ: 0.58 };

      // Relaxed gently elevated / lazily swaying tail
      const w = Math.sin(t * 0.75);
      const w2 = Math.cos(t * 0.52);
      p.tailY = [0.16 + w * 0.04, 0.20 + w * 0.06, 0.18 + w * 0.08, 0.14 + w * 0.10, 0.10 + w * 0.12, 0.08 + w * 0.13];
      p.tailZ = [-0.26 + w2 * 0.02, -0.18 + w2 * 0.03, -0.06, 0.08, 0.16, 0.18];
      const descent = reduced ? 0 : Math.sin(Math.PI * smoothstep(.06, .82, st));
      p.frontL.midZ += .23 * descent;
      p.chestRot.z -= .12 * descent;
      p.jumpFrontContact = descent;
      return;
    }

    if (state === 'settle_sleep') {
      this.evaluateStatePose(this._beforeSleep, st, reduced);
      blendPoseInPlace(this._sleepEntry, p, 1);
      const entry = this._sleepEntry;
      const rest = this._sleepPose;
      applyZuckerwatteSleepingShape(rest, this._sleepPosture);

      // Let the haunches take weight before the chest descends. Fold the
      // forelegs in succession, then release the neck and finally the tail.
      const hips = smoothstep(.20, 1.77, st);
      const chest = smoothstep(.45, 2.19, st);
      const head = smoothstep(1.34, 2.90, st);
      const left = smoothstep(.65, 1.58, st);
      const right = smoothstep(1.18, 2.13, st);
      const tail = smoothstep(1.72, 3.32, st);
      blendPoseInPlace(p, rest, chest);
      p.pelvisPosY = lerp(entry.pelvisPosY, rest.pelvisPosY, hips);
      Object.assign(p.pelvisRot, entry.pelvisRot);
      lerpVec3(p.pelvisRot, rest.pelvisRot, hips);
      const elbowFold = smoothstep(1.02, 1.34, st) * (1 - smoothstep(1.56, 1.98, st));
      p.spineMidRot.z += elbowFold * .13;
      p.chestRot.y -= elbowFold * .09;
      Object.assign(p.neckRot, entry.neckRot);
      Object.assign(p.headRot, entry.headRot);
      lerpVec3(p.neckRot, rest.neckRot, head);
      lerpVec3(p.headRot, rest.headRot, head);
      p.neckRot.z -= .12 * smoothstep(.10, .45, st) * (1 - smoothstep(.50, 1.27, st));
      Object.assign(p.frontL, entry.frontL);
      Object.assign(p.frontR, entry.frontR);
      Object.assign(p.hindL, entry.hindL);
      Object.assign(p.hindR, entry.hindR);
      lerpLeg(p.frontL, rest.frontL, left);
      lerpLeg(p.frontR, rest.frontR, right);
      lerpLeg(p.hindL, rest.hindL, hips);
      lerpLeg(p.hindR, rest.hindR, hips);

      if (this._beforeSleep === 'stand') {
        // Start from the bind stance. Each paw travels only while it is
        // unloaded, while the other feet keep their support targets.
        const folds = [left, right, smoothstep(.25, 1.13, st), smoothstep(.58, 1.46, st)];
        p.sleepContact = smoothstep(0, .35, st);
        for (let i = 0; i < p.sleepPaws.length; i++) {
          const fold = folds[i];
          const target = rest.sleepPaws[i];
          const paw = p.sleepPaws[i];
          const front = i < 2;
          const side = i % 2 === 0 ? -1 : 1;
          paw.x = lerp(front ? .065 : -.116, target.x, fold);
          const toesClear = smoothstep(.18, .42, st) * (1 - smoothstep(.60, .98, st));
          paw.y = target.y * fold + Math.sin(Math.PI * fold) * .014 + toesClear * (front ? 0 : .011);
          paw.z = lerp(side * (front ? .040 : .050), target.z, fold);
        }
      }
      for (let i = 0; i < p.tailY.length; i++) {
        const follow = Math.pow(tail, 1 + .26 * i);
        p.tailY[i] = lerp(entry.tailY[i], rest.tailY[i], follow);
        p.tailZ[i] = lerp(entry.tailZ[i], rest.tailZ[i], follow);
      }
      p.eyeClosed = smoothstep(1.74, 3.2, st);
      return;
    }

    if (state === 'sleep') {
      applyZuckerwatteSleepingShape(p, this._sleepPosture);
      if (!reduced && this._sleepShiftTime < 3.1) {
        applyZuckerwatteSleepingShape(this._sleepPose, this._previousSleepPosture);
        const shift = smoothstep(0, 3.1, this._sleepShiftTime);
        blendPoseInPlace(p, this._sleepPose, 1 - shift);
        if (this._previousSleepPosture === 'curled' && this._sleepPosture === 'side') {
          // Uncoil over the lower elbow first. The shoulder turns before
          // the cheek descends and the tip of the tail follows the pelvis.
          const brace = smoothstep(.15, .95, this._sleepShiftTime) *
            (1 - smoothstep(1.22, 2.55, this._sleepShiftTime));
          p.neckRot.z += brace * .17;
          p.headRot.z += brace * .22;
          const passFront = smoothstep(.58, 1.17, this._sleepShiftTime) *
            (1 - smoothstep(1.90, 2.45, this._sleepShiftTime));
          const passHind = smoothstep(.80, 1.62, this._sleepShiftTime) *
            (1 - smoothstep(2.07, 2.77, this._sleepShiftTime));
          p.sleepPaws[1].y += passFront * .018;
          p.sleepPaws[3].y += passHind * .019;
          p.frontR.pawZ += passFront * .10;
          p.hindR.pawZ += passHind * .10;
          p.pelvisRot.z += passHind * .15;
          const tailDelay = smoothstep(.70, 3.1, this._sleepShiftTime);
          for (let i = 0; i < p.tailY.length; i++) {
            const follow = Math.pow(tailDelay, 1 + .19 * i);
            p.tailY[i] = lerp(this._sleepPose.tailY[i], p.tailY[i], follow);
            p.tailZ[i] = lerp(this._sleepPose.tailZ[i], p.tailZ[i], follow);
          }
        }
      }
      const wake = reduced ? 0 : smoothstep(0, 1, this._wake);
      const doze = reduced || this._eyesAlreadyClosed ? 1 : smoothstep(.12, 1.65, st);
      p.eyeClosed = doze * (1 - wake * .79);
      p.headRot.z += wake * .12 + (1 - doze) * .14;
      p.earLRot.y += Math.sin(wake * Math.PI) * .14;
      p.earLRot.z = -0.16;
      p.earRRot.z = -0.16;
      return;
    }

    if (state === 'wake_stretch') {
      // Eyes and ears wake first, the forepaws reach one after the other, then the weight comes forward.
      const rise = smoothstep(.08, .83, st);
      const release = smoothstep(1.47, 3.16, st);
      const s = smoothstep(.43, 1.66, st) * (1 - release);
      const leading = smoothstep(.44, .9, st) * (1 - smoothstep(.95, 1.63, st));
      const side = this._variationSeed % 2 ? 1 : -1;
      p.stretchWeight = s;
      p.standWeight = release;
      p.pivotWeight = release * smoothstep(.16, 1.15, Math.abs(this._turnRate));

      p.pelvisPosY = lerp(lerp(.071, .135, rise), .150, s); // rump lifts gracefully high!
      p.pelvisPosX = -.024 * s + .011 * Math.sin(release * Math.PI);
      p.pelvisPosZ = leading * side * .008;
      p.pelvisRot.z = lerp(.12 * (1 - rise), -.46, s);
      p.chestRot.x = leading * side * .075; // spine slopes down toward front paws
      p.spineMidRot.z = lerp(0.06, 0.18, s); // feline swayback arch!
      p.chestRot.z = lerp(0.0, 0.16, s);
      p.neckRot.z = lerp(0.0, -0.03, s);
      p.headRot.z = lerp(-.18 + .21 * rise, -.21, s) + Math.sin(release * Math.PI) * .078;
      p.headRot.x = leading * side * .12;

      // Front legs reach far forward along the surface!
      p.frontL = {
        upperZ: lerp(.25 * (1 - rise), 1.05, s) + leading * side * .12,
        upperX: -0.04,
        upperY: 0,
        midZ: lerp(.20 * (1 - release), .12, s),
        pawZ: lerp(-.45 * (1 - release), -1.05, s),
      };
      p.frontR = {
        upperZ: lerp(.25 * (1 - rise), 1.05, s) - leading * side * .12,
        upperX: 0.04,
        upperY: 0,
        midZ: lerp(.20 * (1 - release), .12, s),
        pawZ: lerp(-.45 * (1 - release), -1.05, s),
      };

      // Hind legs stand tall & planted while rump lifts
      p.hindL = {
        upperZ: lerp(.55 * (1 - rise), .22, s),
        upperX: 0.06,
        upperY: 0,
        midZ: lerp(-.85 * (1 - rise), -.14, s),
        pawZ: lerp(.25 * (1 - rise), -.06, s),
      };
      p.hindR = {
        upperZ: lerp(.55 * (1 - rise), .22, s),
        upperX: -0.06,
        upperY: 0,
        midZ: lerp(-.85 * (1 - rise), -.14, s),
        pawZ: lerp(.25 * (1 - rise), -.06, s),
      };

      // Tail arches high & proud with a tiny quiver at peak stretch
      const quiver = Math.sin(t * 14) * .025 * smoothstep(.7, 1, s);
      p.tailY = [quiver, quiver * 1.2, 0.04, 0.06, 0.05, 0.04];
      p.tailZ = [
        lerp(-0.24, -0.58, s),
        lerp(-0.18, -0.42, s),
        lerp(-0.08, -0.18, s),
        lerp(0.06, 0.12, s),
        lerp(0.14, 0.28, s),
        lerp(0.16, 0.30, s),
      ];

      // Subtle satisfied squint during peak stretch
      p.eyeClosed = Math.max(.80 * (1 - smoothstep(.06, .48, st)), s * .67);
      p.earLRot.y += .10 * Math.sin(rise * Math.PI) + side * leading * .07;
      p.earRRot.y -= .07 * Math.sin(rise * Math.PI);
      p.earLRot.z = -0.06 - s * 0.18;
      p.earRRot.z = -0.06 - s * 0.18;
      return;
    }

    if (state === 'yawn') {
      // Cozy feline yawn layered on top of her resting posture (sit or lie)
      this.evaluateStatePose(this._returnState === 'sit' ? 'sit' : 'lie', st, reduced);

      // 0..0.85s: open wide; 0.85..1.85s: hold peak yawn; 1.85..2.55s: close jaw; 2.55..3.1s: gentle settle
      const openCurve = smoothstep(0.15, 0.9, st) * (1 - smoothstep(1.8, 2.55, st));
      const settleLick = smoothstep(2.5, 2.72, st) * (1 - smoothstep(2.78, 3.02, st));

      p.headRot.z += openCurve * 0.26; // head tilts gently up
      p.neckRot.z += openCurve * 0.10;
      p.jawOpen = openCurve;
      p.tongueOut = Math.max(openCurve * 0.85, settleLick * 0.45);
      p.eyeClosed = Math.max(p.eyeClosed, openCurve * 0.92); // contented yawn squint
      // Ears fold softly back during peak yawn
      p.earLRot.z -= openCurve * 0.28;
      p.earRRot.z -= openCurve * 0.28;
      p.earLRot.y -= openCurve * 0.18;
      p.earRRot.y += openCurve * 0.18;
      return;
    }

    if (state === 'groom') {
      // Grooming & paw-licking from a poised seated posture:
      // Lifts one front paw toward her muzzle, rhythmically licks (jaw + tongue + head dip),
      // then gently wipes her cheek/ear!
      this.evaluateStatePose(this._returnState === 'lie' ? 'lie' : 'sit', st, reduced);
      const side = this._groomSide; // 1 = left paw, -1 = right paw
      const lift = smoothstep(0.25, 0.85, st) * (1 - smoothstep(5.4, 6.2, st));

      // Phase A (0.8..3.4s): rhythmic paw licking; Phase B (3.4..5.4s): cheek/ear wash sweeps
      const wipe = smoothstep(3.21, 3.63, st);
      const lickCycle = Math.sin((st - 0.8) * 6.4);
      const wipeCycle = Math.sin((st - 3.35) * 4.2);
      p.cheekWipe = wipe * (.55 + wipeCycle * .32);
      if (side === 1) p.groomLeft = lift;
      else p.groomRight = lift;
      p.neckRot.z -= lift * lerp(.24, .12, wipe);

      // Slight torso lean away from lifted paw for natural balance
      p.chestRot.x += side * 0.08 * lift;
      p.neckRot.y += -side * 0.18 * lift;
      p.headRot.y += -side * 0.16 * lift;
      p.headRot.x += side * 0.14 * lift;

      p.headRot.z -= lerp(.28 + lickCycle * .09, .14 - wipeCycle * .12, wipe) * lift;
      p.headRot.x += side * (.20 + wipeCycle * .10) * lift * wipe;
      p.jawOpen = Math.max(0, lickCycle) * .24 * lift * (1 - wipe);
      p.tongueOut = Math.max(0, lickCycle) * .65 * lift * (1 - wipe);
      const ear = side === 1 ? p.earLRot : p.earRRot;
      ear.z -= (.10 + wipeCycle * .055) * lift * wipe;

      const paw = side === 1 ? p.frontL : p.frontR;
      const raisedLeg: LegAngles = {
        upperZ: lerp(paw.upperZ, lerp(.96 + lickCycle * .08, 1.18 + wipeCycle * .18, wipe), lift),
        upperX: lerp(paw.upperX, side * lerp(.36, .28, wipe), lift),
        upperY: lerp(paw.upperY, -side * .24, lift),
        midZ: lerp(paw.midZ, lerp(.88 - lickCycle * .08, .76 - wipeCycle * .18, wipe), lift),
        pawZ: lerp(paw.pawZ, .32, lift),
      };

      if (side === 1) {
        p.frontL = raisedLeg;
      } else {
        p.frontR = raisedLeg;
      }

      // Contented half-closed eyes while grooming
      p.eyeClosed = Math.max(p.eyeClosed, lift * 0.58);
      return;
    }

    if (state === 'scratch') {
      this.evaluateStatePose('sit', st, reduced);
      const shift = smoothstep(.12, .68, st) * (1 - smoothstep(2.32, 3.09, st));
      const lift = smoothstep(.58, 1.04, st) * (1 - smoothstep(2.19, 2.67, st));
      const stroke = Math.sin((st - 1.07) * 21) * smoothstep(1.02, 1.24, st) * (1 - smoothstep(1.91, 2.20, st));
      p.pelvisPosZ += shift * .010;
      p.pelvisRot.y -= shift * .14;
      p.spineMidRot.y -= shift * .37;
      p.chestRot.y -= shift * .61;
      p.chestRot.z -= shift * .42;
      p.neckRot.y -= shift * .83;
      p.neckRot.z -= shift * .45;
      p.headRot.y -= shift * .46;
      p.headRot.z -= shift * .40;
      p.hindL.upperZ += lift * .35;
      p.hindL.upperX += lift * .34;
      p.hindL.midZ += lift * .66;
      p.eyeClosed = shift * .66;
      p.earLRot.z -= shift * .19 + stroke * .07;
      p.scratch = lift;
      p.scratchStroke = stroke;
      return;
    }

    if (state === 'sniff') {
      this.evaluateStatePose('stand', st, reduced);
      const lower = smoothstep(.08, .85, st) * (1 - smoothstep(2.23, 3.15, st));
      const nasal = Math.sin(st * 12.5) * lower * (1 - smoothstep(1.81, 2.2, st));
      p.pelvisPosY -= lower * .011;
      p.pelvisRot.z -= lower * .12;
      p.chestRot.z -= lower * .15;
      p.neckRot.z -= lower * .49;
      p.headRot.z -= lower * .26 + nasal * .020;
      p.headRot.y += lower * (.08 + Math.sin(st * 2.3) * .10);
      p.earLRot.y += lower * .08;
      p.earRRot.y += lower * .11;
      p.tailZ[3] -= lower * .15;
      return;
    }

    if (state === 'stand') {
      p.standWeight = 1;
      p.pivotWeight = reduced ? 0 : smoothstep(.16, 1.15, Math.abs(this._turnRate));
      const planted: LegAngles = { upperZ: 0, upperX: 0, upperY: 0, midZ: 0, pawZ: 0 };
      p.pelvisPosY = .135;
      p.headRot.z = .04;
      p.frontL = planted;
      p.frontR = { ...planted };
      p.hindL = { ...planted };
      p.hindR = { ...planted };
      p.tailY = [.07, .13, .13, .10, .08, .04 + Math.sin(t * .85) * .06];
      p.tailZ = [-.30, -.21, -.10, .01, .11, .13];
      return;
    }

    if (state === 'walk') {
      p.walkWeight = 1;
      // Natural 4-beat lateral-sequence feline walking cycle:
      // HL (0.00) -> FL (0.25) -> HR (0.50) -> FR (0.75)
      const ph = this._walkPhase;
      const twoPi = Math.PI * 2;

      const evalFrontLeg = (legPhase: number): LegAngles => {
        const u = ((legPhase % 1) + 1) % 1;
        const duty = 0.62;
        if (u < duty) {
          // Stance phase: paw planted on ground moving smoothly from +forward to -back
          const s = u / duty; // 0 (touchdown) -> 1 (liftoff)
          const swing = lerp(0.36, -0.34, s);
          const kneeFlex = Math.sin(s * Math.PI) * 0.08;
          return {
            upperZ: swing,
            upperX: 0,
            upperY: 0,
            midZ: -kneeFlex,
            pawZ: -swing * 0.85 + kneeFlex,
          };
        } else {
          // Swing phase: graceful feline paw lift & forward reach
          const s = (u - duty) / (1 - duty); // 0 (liftoff) -> 1 (touchdown)
          const arch = Math.sin(s * Math.PI) ** 2;
          const swing = lerp(-0.34, 0.36, smoothstep(0, 1, s));
          return {
            upperZ: swing + arch * 0.16,
            upperX: 0,
            upperY: 0,
            midZ: -arch * 0.68, // forearm folds cleanly back as paw clears floor
            pawZ: -swing * 0.85 + arch * 0.24,
          };
        }
      };

      const evalHindLeg = (legPhase: number): LegAngles => {
        const u = ((legPhase % 1) + 1) % 1;
        const duty = 0.62;
        if (u < duty) {
          // Stance phase: hind paw drives body smoothly forward
          const s = u / duty;
          const swing = lerp(0.34, -0.34, s);
          const flex = Math.sin(s * Math.PI) * 0.10;
          return {
            upperZ: swing,
            upperX: 0,
            upperY: 0,
            midZ: -flex,
            pawZ: -swing * 0.7 + flex,
          };
        } else {
          // Swing phase: hock flexes neatly forward
          const s = (u - duty) / (1 - duty);
          const arch = Math.sin(s * Math.PI) ** 2;
          const swing = lerp(-0.34, 0.34, smoothstep(0, 1, s));
          return {
            upperZ: swing + arch * 0.22,
            upperX: 0,
            upperY: 0,
            midZ: -arch * 0.56,
            pawZ: -swing * 0.7 + arch * 0.20,
          };
        }
      };

      p.hindL = evalHindLeg(ph);
      p.frontL = evalFrontLeg(ph + 0.25);
      p.hindR = evalHindLeg(ph + 0.50);
      p.frontR = evalFrontLeg(ph + 0.75);

      // Coherent feline spine mechanics: subtle double-frequency vertical bob + lateral S-sway + head stabilization!
      const bob = Math.sin(ph * twoPi * 2) * 0.0055;
      const sway = Math.sin(ph * twoPi);
      const pitchWave = Math.cos(ph * twoPi * 2) * 0.032;

      p.pelvisPosY = 0.132 + bob;
      p.pelvisPosZ = sway * 0.005;
      p.pelvisRot.z = pitchWave;
      p.pelvisRot.y = sway * 0.065;
      p.pelvisRot.x = -sway * 0.045;

      p.spineMidRot.y = -sway * 0.09;
      p.spineMidRot.z = -pitchWave * 0.6;
      p.chestRot.y = -sway * 0.05;
      p.chestRot.z = -pitchWave * 0.4;

      // Head stays calmly stabilized forward while walking (classic feline stealth/grace)
      p.neckRot.y = sway * 0.06;
      p.neckRot.z = 0.05;
      p.headRot.y = sway * 0.03;
      p.headRot.z = -0.06 - bob * 1.4;

      // Tail held gracefully upright with a soft question-mark tip swaying opposite to hip sway
      const ts = Math.sin(ph * twoPi - 0.5);
      p.tailY = [ts * 0.10, ts * 0.14, ts * 0.16, ts * 0.15, ts * 0.12, ts * 0.10];
      p.tailZ = [-0.46, -0.34, -0.14, 0.10, 0.22, 0.24];
      return;
    }

    if (state === 'jump') {
      // Five-phase believable feline jump driven by navigation's jumpProgress in [0..1]:
      // 0.00..0.24: Preparation & deep coiled crouch (aiming head at landing target)
      // 0.24..0.38: Explosive takeoff (hind legs push off powerfully, spine pitches up)
      // 0.38..0.72: Airborne parabolic arc (body follows velocity tangent, front paws reach, hind legs trail)
      // 0.72..0.86: Front-paw touchdown & absorption (front paws meet surface first!)
      // 0.86..1.00: Hind-leg landing & smooth recovery to standing poise
      const u = this._jumpProgress;
      const pitch = this._jumpPitch;
      p.jumpFrontContact = (1 - smoothstep(.16, JUMP_RELEASE, u)) + smoothstep(JUMP_FRONT_CONTACT, JUMP_FRONT_CONTACT + .065, u);
      p.jumpHindContact = (1 - smoothstep(.235, JUMP_RELEASE, u)) + smoothstep(JUMP_HIND_CONTACT - .04, JUMP_HIND_CONTACT + .05, u);

      if (u < 0.24) {
        // Phase 1: Coiled crouch preparation
        const c = smoothstep(0.0, 0.22, u);
        p.pelvisPosY = lerp(0.132, 0.072, c);
        p.pelvisRot.z = lerp(0, 0.22, c);
        p.spineMidRot.z = lerp(0, -0.12, c);
        p.chestRot.z = lerp(0, -0.14, c);
        p.neckRot.z = lerp(0, 0.24, c);
        p.headRot.z = lerp(0, Math.max(0.05, pitch * 0.55), c);

        // Coiled limbs ready to spring
        p.frontL = { upperZ: lerp(0, 0.35, c), upperX: -0.05, upperY: 0, midZ: lerp(0, -0.45, c), pawZ: lerp(0, 0.15, c) };
        p.frontR = { upperZ: lerp(0, 0.35, c), upperX: 0.05, upperY: 0, midZ: lerp(0, -0.45, c), pawZ: lerp(0, 0.15, c) };
        p.hindL = { upperZ: lerp(0, 0.85, c), upperX: 0.10, upperY: 0, midZ: lerp(0, -1.25, c), pawZ: lerp(0, 0.42, c) };
        p.hindR = { upperZ: lerp(0, 0.85, c), upperX: -0.10, upperY: 0, midZ: lerp(0, -1.25, c), pawZ: lerp(0, 0.42, c) };

        // Alert perked ears & low poised tail flick
        p.earLRot.y = -0.08;
        p.earRRot.y = 0.08;
        const flick = Math.sin(u * 28) * 0.12 * c;
        p.tailY = [flick, flick * 1.3, flick * 1.5, flick * 1.4, flick, flick * 0.8];
        p.tailZ = [0.14, 0.06, -0.04, -0.12, -0.10, -0.08];
      } else if (u < 0.38) {
        // Phase 2: Explosive takeoff spring
        const k = smoothstep(0.24, 0.38, u);
        p.pelvisPosY = lerp(0.072, 0.136, k);
        p.pelvisRot.z = lerp(0.22, Math.max(0.28, pitch * 0.72), k);
        p.spineMidRot.z = lerp(-0.12, 0.12, k);
        p.chestRot.z = lerp(-0.14, 0.10, k);
        p.neckRot.z = lerp(0.24, -0.10, k);
        p.headRot.z = lerp(0.18, -0.12, k);

        // Front legs tuck & reach forward, hind legs drive straight back!
        p.frontL = { upperZ: lerp(0.35, 0.82, k), upperX: 0, upperY: 0, midZ: lerp(-0.45, -0.35, k), pawZ: -0.25 };
        p.frontR = { upperZ: lerp(0.35, 0.82, k), upperX: 0, upperY: 0, midZ: lerp(-0.45, -0.35, k), pawZ: -0.25 };
        p.hindL = { upperZ: lerp(0.85, -0.78, k), upperX: 0, upperY: 0, midZ: lerp(-1.25, 0.25, k), pawZ: -0.35 };
        p.hindR = { upperZ: lerp(0.85, -0.78, k), upperX: 0, upperY: 0, midZ: lerp(-1.25, 0.25, k), pawZ: -0.35 };

        p.tailY = [0, 0, 0, 0, 0, 0];
        p.tailZ = [0.20, 0.14, 0.08, 0.04, 0.02, 0.0];
      } else if (u < JUMP_FRONT_CONTACT) {
        // Phase 3: Airborne parabolic flight (follows velocity tangent pitch!)
        const air = (u - 0.38) / (JUMP_FRONT_CONTACT - .38); // 0 -> 1 across airborne arc
        p.pelvisPosY = 0.135;
        p.pelvisRot.z = pitch * 0.78;
        // Spine subtly arches over the apex then extends toward landing
        const apexArch = Math.sin(air * Math.PI);
        p.spineMidRot.z = -0.14 * apexArch;
        p.chestRot.z = -0.08 * apexArch;
        p.neckRot.z = -pitch * 0.35;
        p.headRot.z = -pitch * 0.28;

        // Front paws reach steadily forward anticipating landing; hind legs trail then tuck forward
        p.frontL = {
          upperZ: lerp(0.82, 0.62, air),
          upperX: 0,
          upperY: 0,
          midZ: lerp(-0.35, 0.05, air),
          pawZ: lerp(-0.25, -0.45, air),
        };
        p.frontR = { ...p.frontL };
        p.hindL = {
          upperZ: lerp(-0.78, 0.38, smoothstep(0.35, 1.0, air)),
          upperX: 0,
          upperY: 0,
          midZ: lerp(0.25, -0.58, smoothstep(0.3, 1.0, air)),
          pawZ: lerp(-0.35, 0.20, air),
        };
        p.hindR = { ...p.hindL };

        // Counter-balancing trailing tail
        p.tailY = [0, 0, 0, 0, 0, 0];
        p.tailZ = [
          lerp(0.22, -0.26, air),
          lerp(0.16, -0.20, air),
          lerp(0.10, -0.12, air),
          lerp(0.05, -0.04, air),
          0.02,
          0.04,
        ];
      } else if (u < JUMP_HIND_CONTACT) {
        // Phase 4: Front-paw touchdown & soft impact absorption (front paws first!)
        const ld = (u - JUMP_FRONT_CONTACT) / (JUMP_HIND_CONTACT - JUMP_FRONT_CONTACT);
        const absorb = Math.sin(ld * Math.PI);
        p.pelvisPosY = lerp(0.135, 0.118, ld) - .024 * absorb;
        p.pelvisRot.z = lerp(pitch * 0.5, -0.18, ld);
        p.spineMidRot.z = 0.10 * absorb;
        p.chestRot.z = 0.14 * absorb;
        p.neckRot.z = 0.12;
        p.headRot.z = -0.08;

        // Front paws absorb cleanly; hind legs swing down to land
        p.frontL = { upperZ: lerp(0.55, 0.18, ld), upperX: 0, upperY: 0, midZ: -0.35 * absorb, pawZ: -0.18 };
        p.frontR = { ...p.frontL };
        p.hindL = { upperZ: lerp(0.45, 0.28, ld), upperX: 0, upperY: 0, midZ: lerp(-0.65, -0.45, ld), pawZ: 0.15 };
        p.hindR = { ...p.hindL };

        p.tailY = [0, 0, 0, 0, 0, 0];
        p.tailZ = [-0.36, -0.28, -0.16, -0.02, 0.10, 0.12];
      } else {
        // Phase 5: Hind-leg landing & smooth recovery to standing poise
        const rec = smoothstep(JUMP_HIND_CONTACT, 1.0, u);
        const settle = Math.sin((1 - rec) * Math.PI) * 0.5;
        p.pelvisPosY = lerp(0.118, 0.134, rec) - settle * .012;
        p.pelvisRot.z = lerp(-0.18, 0, rec);
        p.spineMidRot.z = 0;
        p.chestRot.z = 0;
        p.neckRot.z = lerp(0.12, 0.04, rec);
        p.headRot.z = lerp(-0.08, -0.05, rec);

        p.frontL = { upperZ: lerp(0.18, 0.0, rec), upperX: 0, upperY: 0, midZ: -0.18 * settle, pawZ: 0 };
        p.frontR = { ...p.frontL };
        p.hindL = { upperZ: lerp(0.32, 0.0, rec), upperX: 0, upperY: 0, midZ: lerp(-0.42, 0.0, rec), pawZ: 0 };
        p.hindR = { ...p.hindL };

        p.tailY = [0.04, 0.06, 0.06, 0.04, 0.02, 0];
        p.tailZ = [-0.34, -0.24, -0.10, 0.06, 0.14, 0.16];
      }
      return;
    }
  }

  private applySocialReaction(): void {
    const reaction = this.socialReaction;
    if (!reaction || this._action !== 'idle' || this._state === 'jump') return;

    const p = this._targetPose;
    p.earLRot.y += reaction.ears * .22;
    p.earRRot.z -= reaction.ears * .15;
    for (let i = 3; i < p.tailY.length; i++) p.tailY[i] += reaction.tail * (i - 2) / 3;

    if (this._state === 'sleep') {
      p.eyeClosed = Math.max(.05, p.eyeClosed - reaction.peek);
      return;
    }
    if (this._state !== 'lie' && this._state !== 'sit' && this._state !== 'stand') return;

    p.eyeClosed = Math.max(p.eyeClosed, reaction.blink);
    p.chestRot.z -= reaction.lean * (this._state === 'stand' ? .028 : .05);
    p.gazeYaw += reaction.yaw * .88;
    p.gazePitch += reaction.pitch;
    p.neckRot.z += reaction.lean * .045;
    p.eyeYaw += reaction.yaw * .19;
    p.eyePitch += reaction.pitch * .14;
    p.headRot.z += reaction.lean * .085;
    p.headRot.x += reaction.yaw * (.28 + reaction.rub * .55);
    p.headRot.z += reaction.rub * .14;
    p.jawOpen = Math.max(p.jawOpen, reaction.voice);
  }

  private applyFacialAndActionLayers(): void {
    const p = this._targetPose;
    const t = this._totalTime;

    // 2. Natural blinking & affectionate slow blinking (when eyes aren't already closed by sleep/yawn)
    if (this._blinkElapsed > 0) {
      const progress = 1 - this._blinkElapsed / this._blinkDuration;
      // Slow blinks linger softly at closed apex; normal blinks snap smoothly
      const blinkVal = this._isSlowBlink
        ? smoothstep(0, 0.35, progress) * (1 - smoothstep(0.65, 1, progress))
        : Math.sin(progress * Math.PI);
      p.eyeClosed = Math.max(p.eyeClosed, blinkVal);
    }

    if (this._state === 'sleep' || this._state === 'settle_sleep') {
      if (this._action !== 'idle') {
        const response = this._action === 'pet' ? .4 : .22;
        p.eyeClosed *= 1 - response;
        p.earRRot.y += response * .28;
        p.earLRot.x += response * .1;
      }
      return;
    }

    if (this._action === 'pet') {
      p.eyeClosed = Math.max(p.eyeClosed, 0.76);
      p.headRot.z += 0.14 + Math.sin(t * 1.7) * 0.045;
      p.headRot.y += Math.sin(t * 0.95) * 0.09;
      p.headRot.x += Math.sin(t * 1.2) * 0.08;
      p.neckRot.z += 0.06;
      // Happy curled question-mark tail wave
      p.tailZ[0] += 0.36;
      p.tailZ[1] += 0.28;
      p.tailY[2] += Math.sin(t * 2.2) * 0.18;
      p.tailY[3] += Math.sin(t * 2.2 - 0.5) * 0.24;
    } else if (this._action === 'feed') {
      p.neckRot.z -= 0.34;
      p.headRot.z -= 0.28 + Math.sin(t * 2.8) * 0.06;
      p.jawOpen = Math.max(p.jawOpen, (Math.sin(t * 6.4) * 0.5 + 0.5) * 0.22);
      p.earLRot.y -= 0.08;
      p.earRRot.y += 0.08;
      p.tailY[3] += Math.sin(t * 5.2) * 0.16;
      p.tailY[4] += Math.sin(t * 5.2 - 0.4) * 0.22;
    } else if (this._action === 'play') {
      // Synced with rolling yarn ball: hunter crouch + butt-wiggle + alternating left/right paw swipes!
      const wave = Math.sin(t * 2.45);
      const rightSwipe = Math.pow(Math.max(0, wave), 3);
      const leftSwipe = Math.pow(Math.max(0, -wave), 3);
      const wiggle = Math.sin(t * 14.5) * (1 - Math.max(rightSwipe, leftSwipe)) * 0.11;
      p.eyeClosed = 0;
      p.gazeYaw += wave * 0.28;
      p.gazePitch -= 0.12;
      p.headRot.y += wave * 0.18;
      p.earLRot.y += 0.18;
      p.earRRot.y -= 0.18;
      p.pelvisRot.y += wiggle - rightSwipe * 0.09 + leftSwipe * 0.09;
      p.frontR.upperZ += 0.18 + rightSwipe * 0.52;
      p.frontR.midZ += 0.28 * rightSwipe;
      p.frontL.upperZ += 0.18 + leftSwipe * 0.52;
      p.frontL.midZ += 0.28 * leftSwipe;
      p.tailY[2] += Math.sin(t * 7.2) * 0.24;
      p.tailY[3] += Math.sin(t * 7.2 - 0.6) * 0.32;
    } else if (this._action === 'laser') {
      // Intense red-dot predator mode: low crouch, wide bright eyes, butt-wiggle & pounce swipes!
      p.eyeClosed = 0;
      p.gazeYaw += Math.max(-0.68, Math.min(0.68, this._laserYaw * 0.85));
      p.gazePitch = -0.22;
      p.earLRot.y += 0.22;
      p.earRRot.y -= 0.22;
      if (this._state !== 'walk') {
        const close = this._laserDist < 0.62;
        const pounceCycle = Math.sin(t * 4.2);
        const swipe = close ? Math.pow(Math.max(0, pounceCycle), 4) : 0;
        const buttWiggle = Math.sin(t * 17.5) * (close ? 0.16 : 0.11);
        p.pelvisPosY -= 0.022;
        p.chestRot.z -= 0.15;
        p.pelvisRot.y += buttWiggle;
        p.pelvisPosZ += Math.sin(t * 17.5) * 0.011;
        p.frontR.upperZ += 0.14 + swipe * 0.56;
        p.frontR.midZ += swipe * 0.34;
        p.frontL.upperZ += swipe * 0.28;
        p.tailZ[0] -= 0.18;
        p.tailY[2] += Math.sin(t * 11) * 0.28;
        p.tailY[3] += Math.sin(t * 11 - 0.6) * 0.36;
      }
    } else if (this._action === 'trick' && this._trick) {
      const tt = this._trickTime;
      if (this._trick === 'zoomies') {
        if (tt < 2.15) {
          // Phase 1: Iconic Halloween crab-cat arched back + bouncy hop!
          const env = smoothstep(0, 0.22, tt) * (1 - smoothstep(1.85, 2.15, tt));
          const hop = Math.abs(Math.sin(tt * 10.5)) * 0.028 * env;
          p.eyeClosed = 0;
          p.pelvisPosY += hop + 0.015 * env;
          p.spineMidRot.z += 0.38 * env;
          p.pelvisRot.z += 0.22 * env;
          p.chestRot.z -= 0.24 * env;
          p.pelvisRot.y += Math.sin(tt * 13) * 0.16 * env;
          p.earLRot.y -= 0.24 * env;
          p.earRRot.y += 0.24 * env;
          p.tailZ[0] = 0.68 * env;
          p.tailZ[1] = 0.45 * env;
          p.tailZ[2] = 0.24 * env;
          p.tailY[2] += Math.sin(tt * 16) * 0.24 * env;
        } else if (tt < 4.0) {
          // Phase 2: Sudden comedic GREEBLES freeze staring intensely at invisible ceiling ghost!
          const env = smoothstep(2.15, 2.32, tt) * (1 - smoothstep(3.75, 4.0, tt));
          p.eyeClosed = 0;
          p.gazePitch = 0.36 * env;
          p.gazeYaw = Math.sin(tt * 1.4) * 0.28 * env;
          p.neckRot.z += 0.28 * env;
          p.headRot.z += 0.26 * env;
          p.earLRot.y += 0.22 * env;
          p.earRRot.y -= 0.22 * env;
          p.tailY[3] += Math.sin(tt * 15) * 0.28 * env;
          p.tailY[4] += Math.sin(tt * 15 - 0.5) * 0.36 * env;
        } else {
          // Phase 3: Dignified "nothing happened" casual paw groom!
          const env = smoothstep(4.0, 4.25, tt) * (1 - smoothstep(5.1, 5.4, tt));
          p.eyeClosed = Math.max(p.eyeClosed, 0.42 * env);
          p.groomRight = 0.85 * env;
          p.headRot.z -= 0.16 * env;
        }
      } else if (this._trick === 'biscuits') {
        // Master Biscuit Baker: rhythmic alternating front-paw kneading + blissed-out eyes!
        const env = smoothstep(0, 0.35, tt) * (1 - smoothstep(5.1, 5.6, tt));
        const kneadL = Math.max(0, Math.sin(tt * 5.2)) * env;
        const kneadR = Math.max(0, Math.sin(tt * 5.2 + Math.PI)) * env;
        p.eyeClosed = Math.max(p.eyeClosed, 0.72 * env);
        p.headRot.z -= 0.1 * env;
        p.headRot.x += Math.sin(tt * 2.6) * 0.08 * env;
        p.chestRot.x += (kneadL - kneadR) * 0.08;
        p.frontL.upperZ += kneadL * 0.38;
        p.frontL.midZ += kneadL * 0.34;
        p.frontL.pawZ -= kneadL * 0.28;
        p.frontR.upperZ += kneadR * 0.38;
        p.frontR.midZ += kneadR * 0.34;
        p.frontR.pawZ -= kneadR * 0.28;
        p.tailZ[0] += 0.38 * env;
        p.tailY[2] += Math.sin(tt * 2.6) * 0.22 * env;
      } else if (this._trick === 'belly_flop') {
        // Dramatic side/back belly flop with adorable curled air-biscuit bunny paws!
        const env = smoothstep(0, 0.65, tt) * (1 - smoothstep(4.5, 5.2, tt));
        p.sleepRoll = 1.12 * env;
        p.pelvisPosY = lerp(p.pelvisPosY, 0.068, env);
        p.seatedWeight *= 1 - env;
        p.restingWeight = Math.max(p.restingWeight, env * 0.85);
        p.frontL.upperZ += (0.55 + Math.sin(tt * 5.4) * 0.14) * env;
        p.frontL.midZ += 0.72 * env;
        p.frontR.upperZ += (0.55 + Math.sin(tt * 5.4 + 1.4) * 0.14) * env;
        p.frontR.midZ += 0.72 * env;
        p.headRot.z += 0.16 * env;
        p.gazeYaw += Math.sin(tt * 1.1) * 0.22 * env;
        p.tailY[2] += Math.sin(tt * 2.4) * 0.22 * env;
      } else if (this._trick === 'sneeze') {
        if (tt < 1.35) {
          // Deadpan judging squint
          const env = smoothstep(0, 0.28, tt);
          p.eyeClosed = Math.max(p.eyeClosed, 0.46 * env);
          p.earLRot.y -= 0.2 * env;
          p.earRRot.y += 0.2 * env;
          p.headRot.z -= 0.08 * env;
        } else if (tt < 1.88) {
          // Inhale build-up nose scrunch
          const u = (tt - 1.35) / 0.53;
          p.eyeClosed = Math.max(p.eyeClosed, 0.46 + u * 0.48);
          p.neckRot.z += 0.26 * u;
          p.headRot.z += 0.28 * u;
          p.jawOpen = Math.max(p.jawOpen, 0.18 * u);
        } else if (tt < 2.65) {
          // ACHOO!! Rapid full-body head-shake sneeze!
          const u = (tt - 1.88) / 0.77;
          const decay = Math.exp(-3.2 * u);
          p.eyeClosed = Math.max(p.eyeClosed, 0.95 * decay);
          p.headRot.z -= 0.34 * decay;
          p.headRot.y += Math.sin(u * 34) * 0.44 * decay;
          p.headRot.x += Math.cos(u * 30) * 0.22 * decay;
          p.jawOpen = Math.max(p.jawOpen, 0.62 * decay);
          p.earLRot.y -= 0.38 * decay;
          p.earRRot.y += 0.38 * decay;
        } else {
          // Dignified embarrassed look-away
          const env = smoothstep(2.65, 3.0, tt) * (1 - smoothstep(4.1, 4.5, tt));
          p.gazeYaw = 0.54 * env;
          p.headRot.z += 0.08 * env;
        }
      }
    }

    // Direct 3D Nose Boop recoil overlay (layers cleanly over any awake state!)
    if (this._boopTime > 0) {
      const u = 1 - this._boopTime / 0.95;
      const env = Math.sin(u * Math.PI) * Math.exp(-1.6 * u);
      p.headRot.z += 0.28 * env;
      p.neckRot.z -= 0.14 * env;
      p.headRot.y += Math.sin(u * Math.PI * 5) * 0.14 * env;
      p.earLRot.y -= 0.32 * env;
      p.earRRot.y += 0.32 * env;
      p.eyeClosed = Math.max(p.eyeClosed, Math.abs(Math.sin(u * Math.PI * 2.5)) * 0.92);
      p.jawOpen = Math.max(p.jawOpen, 0.16 * env);
    }
  }
}
