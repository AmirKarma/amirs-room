import { MathUtils, Vector3 } from 'three';
import type { ZuckerwattePawContact } from './zuckerwattePawContact';

// Stance intervals measured on the asset's root-free Walk clip, in FL/FR/HL/HR order.
const STANCE = [[.025, .49], [.525, .49], [.94, .36], [.44, .36]] as const;

export class ZuckerwatteWalkContact {
  private readonly anchors: { point: Vector3; planted: boolean }[];
  private readonly position = new Vector3();
  private readonly target = new Vector3();
  private readonly pole = new Vector3();
  private readonly paws: { chain: ZuckerwattePawContact; soleOffset: number }[];

  constructor(paws: { chain: ZuckerwattePawContact; soleOffset: number }[]) {
    this.paws = paws;
    this.anchors = paws.map(() => ({ point: new Vector3(), planted: false }));
  }

  public update(phase: number, weight: number, floor: number, forward: Vector3,
    support?: (x: number, z: number) => number | undefined): void {
    for (let i = 0; i < this.paws.length; i++) {
      const [begin, duration] = STANCE[i];
      const progress = (phase - begin + 1) % 1;
      const anchor = this.anchors[i];
      if (weight < .30 || progress >= duration) {
        anchor.planted = false;
        continue;
      }
      const { chain, soleOffset } = this.paws[i];
      chain.foot.getWorldPosition(this.position);
      if (!anchor.planted || Math.hypot(anchor.point.x - this.position.x, anchor.point.z - this.position.z) > .052) {
        anchor.point.copy(this.position);
        anchor.planted = true;
      }
      const edge = MathUtils.smoothstep(progress, 0, .068) * (1 - MathUtils.smoothstep(progress, duration - .066, duration));
      const lock = edge * MathUtils.smoothstep(weight, .30, .88);
      this.target.copy(anchor.point);
      const height = support?.(this.target.x, this.target.z) ?? floor;
      this.target.y = floor + MathUtils.clamp(height - floor, -.065, .065) + soleOffset;
      this.pole.copy(forward).multiplyScalar(i < 2 ? -1 : 1);
      chain.reach(this.target, this.pole, lock);
    }
  }
}
