import { Vector3 } from 'three';
import type { ZuckerwattePawContact } from './zuckerwattePawContact';

/** Keeps stance paws near their contact points while Zuckerwatte changes direction in place. */
export class ZuckerwattePivot {
  private readonly paws: {
    chain: ZuckerwattePawContact;
    ground: Vector3;
    neutral: Vector3;
  }[];
  private readonly start = new Vector3();
  private readonly end = new Vector3();
  private readonly target = new Vector3();
  private readonly pole = new Vector3();
  private stepping = -1;
  private time = 0;
  private active = false;

  constructor(chains: ZuckerwattePawContact[]) {
    this.paws = chains.map(chain => ({ chain, ground: new Vector3(), neutral: new Vector3() }));
  }

  public update(dt: number, weight: number, forward: Vector3): void {
    if (weight < .045) {
      this.active = false;
      this.stepping = -1;
      return;
    }
    let next = -1;
    let longest = .034 ** 2;
    for (const [index, { chain, ground, neutral }] of this.paws.entries()) {
      chain.foot.getWorldPosition(neutral);
      if (!this.active) ground.copy(neutral);
      const drift = (neutral.x - ground.x) ** 2 + (neutral.z - ground.z) ** 2;
      if (drift > longest) {
        next = index;
        longest = drift;
      }
    }
    this.active = true;
    if (this.stepping < 0 && next >= 0) {
      this.stepping = next;
      this.time = 0;
      const { ground, neutral } = this.paws[next];
      this.start.copy(ground);
      this.end.copy(neutral).addScaledVector(this.target.subVectors(neutral, ground), .28);
    }
    this.time = Math.min(1, this.time + dt / .19);
    const eased = this.time * this.time * (3 - 2 * this.time);
    for (const [index, { chain, ground, neutral }] of this.paws.entries()) {
      this.target.copy(ground);
      this.target.y = neutral.y;
      if (index === this.stepping) {
        this.target.lerpVectors(this.start, this.end, eased);
        this.target.y = neutral.y + .025 * Math.sin(this.time * Math.PI) ** 2;
      }
      this.pole.copy(forward).multiplyScalar(index < 2 ? -1 : 1);
      chain.reach(this.target, this.pole, weight);
    }
    if (this.stepping >= 0 && this.time === 1) {
      this.paws[this.stepping].ground.copy(this.end);
      this.stepping = -1;
    }
  }
}
