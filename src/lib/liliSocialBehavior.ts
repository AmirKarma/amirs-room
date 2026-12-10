export type LiliTemperament =
  | 'receptive' | 'curious' | 'relaxed' | 'sleepy' | 'playful' | 'uninterested' | 'overstimulated';

type Contact = 'head' | 'back';

export interface LiliSocialContext {
  stationary: boolean;
  walking: boolean;
  sleeping: boolean;
  comfortable: boolean;
  playful: boolean;
  occupied: boolean;
}

export interface LiliReaction {
  lean: number;
  yaw: number;
  pitch: number;
  blink: number;
  peek: number;
  ears: number;
  tail: number;
  rub: number;
  voice: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const elapsed = (value: number, dt: number) => Math.max(0, value - dt);

export class LiliSocialBehavior {
  public temperament: LiliTemperament = 'receptive';
  public readonly reaction: LiliReaction = {
    lean: 0, yaw: 0, pitch: 0, blink: 0, peek: 0, ears: 0, tail: 0, rub: 0, voice: 0,
  };

  private attention = 0;
  private fullness = 0;
  private quietTime = 0;
  private glance = 0;
  private glanceCooldown = 0;
  private vocalCooldown = 0;
  private vocal = 0;
  private vocalPending = false;
  private twitch = 0;
  private rub = 0;
  private rubCooldown = 0;
  private peek = 0;
  private yaw = 0;
  private pitch = 0;
  private retreat = false;

  public get restingWithVisitor() {
    return this.attention > 0 && (this.temperament === 'relaxed' || this.temperament === 'sleepy');
  }

  public get purrLevel() {
    if (!this.restingWithVisitor) return 0;
    return this.temperament === 'sleepy' ? .34 : .78;
  }

  public notice(yaw: number, pitch: number, context: LiliSocialContext, audible: boolean) {
    if (!context.stationary || context.sleeping || context.occupied || this.attention > 0 || this.quietTime > 0) return;
    if (this.glance <= 0) {
      if (this.glanceCooldown > 0) return;
      this.glance = .65 + Math.random() * .45;
      this.glanceCooldown = 4.2 + Math.random() * 3;
      this.temperament = context.playful ? 'playful' : 'curious';
      this.maybeMeow(audible ? .12 : 0);
    }
    this.aim(yaw, pitch);
  }

  public stroke(contact: Contact, yaw: number, pitch: number, context: LiliSocialContext) {
    if (!context.stationary) {
      if (context.walking && this.twitch < .12) this.twitch = .32;
      return;
    }
    if (this.quietTime > 0 || context.occupied) {
      if (this.twitch < .12) this.twitch = .38;
      if (this.quietTime <= 0) this.temperament = 'uninterested';
      return;
    }

    this.aim(yaw, pitch);
    this.fullness = context.sleeping ? Math.min(.55, this.fullness + .04)
      : this.fullness + (context.comfortable ? .075 : .11);
    if (!context.sleeping && this.fullness >= 1) {
      this.temperament = 'overstimulated';
      this.quietTime = 14;
      this.attention = 0;
      this.glance = 0;
      this.twitch = .7;
      this.retreat = true;
      return;
    }
    if (!context.sleeping && !context.comfortable && this.attention === 0 && Math.random() < .32) {
      this.temperament = 'uninterested';
      this.quietTime = 4.5;
      this.twitch = .5;
      return;
    }

    if (this.attention <= 0 || (this.twitch <= 0 && Math.random() < .27)) {
      this.twitch = .42;
    }
    if (context.sleeping) {
      this.temperament = 'sleepy';
      this.attention = .77;
      if (this.peek === 0 && Math.random() < .26) this.peek = .82;
      return;
    }

    const firstContact = this.attention <= 0;
    this.temperament = 'relaxed';
    this.attention = 1.05;
    if (contact === 'head' && this.rubCooldown <= 0 && !firstContact && Math.random() < .28) {
      this.rub = .8;
      this.rubCooldown = 5.5;
    }
    if (firstContact) this.maybeMeow(.11);
  }

  public update(dt: number, context: LiliSocialContext, enabled: boolean, reduced: boolean) {
    this.attention = elapsed(this.attention, dt);
    this.glance = elapsed(this.glance, dt);
    this.glanceCooldown = elapsed(this.glanceCooldown, dt);
    this.quietTime = elapsed(this.quietTime, dt);
    this.twitch = elapsed(this.twitch, dt);
    this.rub = elapsed(this.rub, dt);
    this.rubCooldown = elapsed(this.rubCooldown, dt);
    this.peek = elapsed(this.peek, dt);
    this.vocal = elapsed(this.vocal, dt);
    this.vocalCooldown = elapsed(this.vocalCooldown, dt);
    this.fullness = Math.max(0, this.fullness - dt * .042);

    if (!enabled || !context.stationary || context.occupied) {
      this.attention = 0;
      this.glance = 0;
      this.rub = 0;
      this.peek = 0;
      this.vocal = 0;
      this.vocalPending = false;
      this.retreat = false;
    }

    if (this.attention <= 0 && this.glance <= 0 && this.quietTime <= 0) {
      this.temperament = context.sleeping ? 'sleepy' : context.occupied || !context.stationary
        ? 'uninterested' : context.playful ? 'playful' : 'receptive';
    }

    const r = this.reaction;
    const awakePet = this.attention > 0 && !context.sleeping;
    const aiming = !context.sleeping && (awakePet || this.glance > 0);
    const safeToReact = enabled && (context.stationary || context.walking);
    const ears = this.twitch > 0 && safeToReact
      ? Math.sin(this.twitch * 19) * Math.min(this.twitch * 2.7, 1)
      : 0;
    const annoyed = this.temperament === 'overstimulated';
    const ease = reduced ? 1 : -Math.expm1(-dt * (aiming ? 6 : 4));
    const lean = awakePet && !reduced ? .78 : 0;
    const yaw = aiming && !reduced ? this.yaw * (awakePet ? .85 : .65) : 0;
    const pitch = aiming && !reduced ? this.pitch : 0;
    r.lean += (lean - r.lean) * ease;
    r.yaw += (yaw - r.yaw) * ease;
    r.pitch += (pitch - r.pitch) * ease;
    const blinkTarget = awakePet ? (reduced ? .58 : .87) : 0;
    r.blink += (blinkTarget - r.blink) * (reduced ? 1 : 1 - Math.exp(-dt * (awakePet ? 3.2 : 2.4)));
    r.peek = !reduced ? Math.sin(Math.PI * this.peek / .82) * .27 : 0;
    r.ears = reduced ? 0 : r.ears + (ears - r.ears) * -Math.expm1(-19 * dt);
    r.tail = r.ears * (annoyed ? .14 : .055);
    r.rub = !reduced && awakePet ? Math.sin(Math.PI * this.rub / .8) : 0;
    r.voice = !reduced && this.vocal > 0 ? Math.sin(Math.PI * this.vocal / .58) * .2 : 0;
  }

  public takeRetreat() {
    const retreat = this.retreat;
    this.retreat = false;
    return retreat;
  }

  public takeVocal() {
    const vocal = this.vocalPending;
    this.vocalPending = false;
    return vocal;
  }

  private aim(yaw: number, pitch: number) {
    this.yaw = clamp(yaw, -.26, .26);
    this.pitch = clamp(pitch, -.13, .13);
  }

  private maybeMeow(chance: number) {
    if (this.vocalCooldown > 0 || Math.random() >= chance) return;
    this.vocalPending = true;
    this.vocal = .58;
    this.vocalCooldown = 18 + Math.random() * 12;
  }
}
