import type { LiliAnimState, LiliPose } from './liliAnimationStateMachine';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
export class ZuckerwatteAmbientMotion {
  private breathPhase = 0;
  private breathDepth = 0;
  private turn = 0;
  private lookIn = .65;
  private lookTime = 99;
  private headYaw = 0;
  private headPitch = 0;
  private eyeYaw = 0;
  private eyePitch = 0;
  private earYaw = 0;
  private routeYaw: number | undefined;
  private targetYaw = 0;
  private targetPitch = 0;
  private curiosity = 0;
  private soundYaw: number | undefined;
  private windowWatching = false;
  private adjustIn = 4.7;
  private adjustTime = 99;
  private pawSide = 1;
  private settling = false;
  private sleepShift = 0;
  private sleepTarget = 0;
  private earIn = 3.8;
  private earTime = 99;
  private earSide = 1;
  private tailIn = 6.7;
  private tailTime = 99;
  private tailSide = 1;

  public update(pose: LiliPose, state: LiliAnimState, dt: number, turnRate: number, petting: number): void {
    const sleep = state === 'sleep';
    const walking = state === 'walk';
    const idle = state === 'sit' || state === 'stand' || state === 'lie';
    const damp = -Math.expm1(-3.3 * dt);
    this.turn += (clamp(turnRate * .19, -.46, .46) - this.turn) * damp;
    this.curiosity += ((this.windowWatching ? 1 : 0) - this.curiosity) * damp;

    this.breathPhase += dt * (sleep ? 1.12 : walking ? 1.95 : 1.48);
    const depth = sleep ? .019 : walking ? .009 : .012;
    this.breathDepth += (depth - this.breathDepth) * damp;
    const breath = Math.sin(this.breathPhase) * this.breathDepth;
    pose.breathScaleY = 1 + breath;
    pose.breathScaleZ = 1 + breath * .68;

    this.updateAttention(pose, state, dt, petting);

    this.earIn -= dt;
    this.earTime += dt;
    if (this.earIn <= 0) {
      this.earIn = (sleep ? 6.5 : 4.6) + Math.random() * 7;
      this.earSide *= -1;
      this.earTime = 0;
    }
    if (state !== 'jump' && this.earTime < .46) {
      const twitch = Math.sin(this.earTime / .46 * Math.PI) ** 2 * Math.cos(this.earTime * 15);
      const ear = this.earSide === 1 ? pose.earLRot : pose.earRRot;
      ear.x += twitch * .13 * this.earSide;
      ear.z += twitch * .11;
    }

    this.tailIn -= dt;
    this.tailTime += dt;
    if (this.tailIn <= 0) {
      this.tailIn = (sleep ? 10 : 6) + Math.random() * 9;
      this.tailSide *= -1;
      this.tailTime = 0;
    }
    for (let i = 1; i < pose.tailY.length; i++) {
      const tip = i / 5;
      const wave = clamp((this.tailTime - .06 * i) / 1.05, 0, 1);
      const flick = Math.sin(wave * Math.PI) ** 2 * Math.cos(wave * 4.7) * this.tailSide;
      pose.tailY[i] += (-this.turn * (walking || state === 'jump' ? .46 : .34) + flick * (sleep ? .054 : walking ? .05 : .17)) * tip;
    }

    if (idle || sleep) this.adjustPosture(pose, state, dt);
  }

  public setWindowWatching(watching: boolean): void {
    if (watching && !this.windowWatching) this.lookIn = Math.min(.38, this.lookIn);
    this.windowWatching = watching;
  }

  public noticeSound(yaw: number): void {
    this.soundYaw = clamp(yaw, -.52, .52);
    this.lookIn = Math.min(this.lookIn, .32);
  }

  public setRouteDirection(yaw?: number): void {
    this.routeYaw = yaw;
  }

  public onPoseChange(previous: LiliAnimState, next: LiliAnimState): void {
    if (next !== 'sit' && next !== 'stand' && next !== 'lie') return;
    if (previous !== 'walk' && previous !== 'jump' && previous !== 'groom' &&
      previous !== 'wake_stretch' && previous !== 'yawn' && previous !== 'scratch' && previous !== 'sniff') return;
    // As the main motion settles, attention moves on and the supporting shoulder follows.
    this.lookIn = Math.min(this.lookIn, previous === 'jump' ? .34 : .18);
    this.adjustIn = Math.min(this.adjustIn, previous === 'jump' ? .58 : .32);
    this.settling = true;
  }

  private updateAttention(pose: LiliPose, state: LiliAnimState, dt: number, petting: number): void {
    const sleep = state === 'sleep';
    const walking = state === 'walk';
    const route = this.routeYaw;
    const hasRoute = route !== undefined;
    this.lookTime += dt;
    this.lookIn -= dt;
    if (this.lookIn <= 0) {
      this.lookIn = (sleep ? 7 : this.windowWatching ? 2 : 1.7) + Math.random() * (sleep ? 5 : 2.8);
      this.lookTime = 0;
      this.targetYaw = this.soundYaw ?? (Math.random() - .5) * (.79 - .36 * this.curiosity);
      this.targetPitch = (Math.random() - .56) * .27 - this.curiosity * .07;
      this.soundYaw = undefined;
    }

    const yaw = hasRoute ? clamp(route, -.62, .62) : this.targetYaw;
    const actionFocus = state === 'jump' ? .18 : state === 'groom' || state === 'sniff' || state === 'scratch' ? .28 : state === 'yawn' ? .55 : 1;
    const strength = sleep ? 0 : (1 - petting) * actionFocus * (walking ? .72 : 1);
    const pitch = hasRoute ? this.targetPitch * .32 - .032 : this.targetPitch;
    const headEase = -Math.expm1(-(hasRoute ? 4.8 : this.lookTime < .16 ? 1.1 : 3.7) * dt);
    const eyeEase = -Math.expm1(-10 * dt);
    this.earYaw += (yaw * (sleep ? .25 : .69) - this.earYaw) * -Math.expm1(-7.3 * dt);
    this.eyeYaw += (yaw * strength * .57 - this.eyeYaw) * eyeEase;
    this.eyePitch += (pitch * strength * .62 - this.eyePitch) * eyeEase;
    this.headYaw += (yaw * strength - this.headYaw) * headEase;
    this.headPitch += (pitch * strength - this.headPitch) * headEase;

    pose.earLRot.y += this.earYaw * (this.earYaw < 0 ? 1 : .24);
    pose.earRRot.y += this.earYaw * (this.earYaw > 0 ? 1 : .24);
    pose.eyeYaw += this.eyeYaw;
    pose.eyePitch += this.eyePitch;
    pose.gazeYaw += this.headYaw;
    pose.gazePitch += this.headPitch;
    pose.headRot.x += this.headYaw * .21;
  }

  private adjustPosture(pose: LiliPose, state: LiliAnimState, dt: number): void {
    const sleep = state === 'sleep';
    this.adjustIn -= dt;
    this.adjustTime += dt;
    if (this.adjustIn <= 0) {
      this.adjustIn = (sleep ? 9 : 6) + Math.random() * 7;
      this.adjustTime = 0;
      this.pawSide *= -1;
      if (sleep) this.sleepTarget = this.sleepTarget > .11 ? 0 : .22;
    }
    this.sleepShift += ((sleep ? this.sleepTarget : 0) - this.sleepShift) * -Math.expm1(-.68 * dt);
    const pulse = Math.sin(clamp(this.adjustTime / (sleep ? 1.6 : 1.12), 0, 1) * Math.PI) ** 2;
    const settling = this.settling ? 1.55 : 1;
    if (this.adjustTime >= 1.7 && this.adjustIn > 2) this.settling = false;
    const side = this.pawSide;
    const paw = side > 0 ? pose.frontL : pose.frontR;
    if (sleep) {
      pose.pelvisRot.y += this.sleepShift * .20;
      pose.spineMidRot.y -= this.sleepShift * .32;
      pose.neckRot.z += this.sleepShift * .22;
      pose.headRot.x -= this.sleepShift * .32;
      paw.pawZ += pulse * Math.sin(this.adjustTime * 10) * .072;
      pose.eyeClosed -= pulse * .21;
    } else {
      pose.pelvisPosZ += pulse * side * .006 * settling;
      pose.chestRot.x -= pulse * side * .039 * settling;
      pose.neckRot.x += pulse * side * .023 * settling;
      if (state === 'sit') {
        paw.midZ += pulse * .20 * settling;
        paw.upperZ -= pulse * .083 * settling;
        paw.pawZ -= pulse * .10;
      }
    }
  }
}
