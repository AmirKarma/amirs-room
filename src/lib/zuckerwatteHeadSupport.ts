import { Bone, Quaternion, SkinnedMesh, Vector3 } from 'three';

/** A contact shell sampled from the coat, independent of the eye and whisker meshes. */
export class ZuckerwatteHeadSupport {
  private readonly indices: number[];
  private readonly vertex = new Vector3();
  private readonly contact = new Vector3();
  private readonly pivot = new Vector3();
  private readonly arm = new Vector3();
  private readonly axis = new Vector3();
  private readonly parentRotation = new Quaternion();
  private readonly correction = new Quaternion();

  private readonly coat: SkinnedMesh;
  private readonly neck: Bone;

  constructor(coat: SkinnedMesh, neck: Bone, head: Bone) {
    this.coat = coat;
    this.neck = neck;
    const { skinIndex, skinWeight, position } = coat.geometry.attributes;
    const joint = coat.skeleton.bones.indexOf(head);
    const cells = new Map<string, number>();
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== joint || skinWeight.getX(i) < .75) continue;
      const key = [position.getX(i), position.getY(i), position.getZ(i)]
        .map(value => Math.round(value / 10)).join('/');
      if (!cells.has(key)) cells.set(key, i);
    }
    this.indices = Array.from(cells.values());
  }

  apply(height: (x: number, z: number) => number | undefined, weight: number, seatCheek: number): number {
    if (weight < .02 || !this.neck.parent) return 0;
    this.coat.updateMatrixWorld(true);
    let gap = Infinity;
    for (const index of this.indices) {
      this.coat.getVertexPosition(index, this.vertex).applyMatrix4(this.coat.matrixWorld);
      const support = height(this.vertex.x, this.vertex.z);
      if (support === undefined || this.vertex.y - support >= gap) continue;
      gap = this.vertex.y - support;
      this.contact.copy(this.vertex);
    }
    if (!Number.isFinite(gap)) return 0;

    // Swing around the neck pivot to close the vertical gap. The body and
    // feet stay planted. Cap the swing at the anatomical range of this rig.
    const delta = gap < 0 ? -gap : -Math.max(0, gap - .002) * seatCheek;
    if (Math.abs(delta) < .001) return seatCheek;
    this.neck.getWorldPosition(this.pivot);
    this.arm.subVectors(this.contact, this.pivot);
    this.axis.set(-this.arm.z, 0, this.arm.x);
    const lever = this.axis.length();
    if (lever < .018) return 0;
    this.axis.divideScalar(lever);
    this.neck.parent.getWorldQuaternion(this.parentRotation).invert();
    this.axis.applyQuaternion(this.parentRotation);
    const angle = Math.max(-.40, Math.min(.40, delta / lever)) * weight;
    this.neck.quaternion.premultiply(this.correction.setFromAxisAngle(this.axis, angle));
    return seatCheek * (1 - Math.min(1, Math.abs(gap + angle * lever) / .025));
  }
}
