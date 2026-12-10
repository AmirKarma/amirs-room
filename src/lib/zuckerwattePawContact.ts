import { Bone, Object3D, Quaternion, Vector3 } from 'three';

/** A two-joint foreleg constraint that preserves the elbow's existing bend plane. */
export class ZuckerwattePawContact {
  private readonly origin = new Vector3();
  private readonly elbow = new Vector3();
  private readonly paw = new Vector3();
  private readonly axis = new Vector3();
  private readonly bend = new Vector3();
  private readonly desiredElbow = new Vector3();
  private readonly desiredPaw = new Vector3();
  private readonly currentDirection = new Vector3();
  private readonly desiredDirection = new Vector3();
  private readonly parentRotation = new Quaternion();
  private readonly delta = new Quaternion();

  private readonly shoulder: Bone;
  private readonly forearm: Bone;
  public readonly foot: Bone;

  constructor(shoulder: Bone, forearm: Bone, foot: Bone) {
    this.shoulder = shoulder;
    this.forearm = forearm;
    this.foot = foot;
  }

  public reach(target: Vector3, pole: Vector3, weight: number, poleStrength = .018): void {
    if (weight <= .002) return;
    this.shoulder.getWorldPosition(this.origin);
    this.forearm.getWorldPosition(this.elbow);
    this.foot.getWorldPosition(this.paw);
    const upperLength = this.elbow.distanceTo(this.origin);
    const lowerLength = this.paw.distanceTo(this.elbow);
    this.axis.subVectors(target, this.origin);
    const distance = this.axis.length();
    if (distance < .001 || upperLength < .001 || lowerLength < .001) return;
    this.axis.multiplyScalar(1 / distance);
    const reach = Math.min(upperLength + lowerLength - .001, Math.max(Math.abs(upperLength - lowerLength) + .001, distance));
    this.bend.subVectors(this.elbow, this.origin);
    this.bend.addScaledVector(this.axis, -this.bend.dot(this.axis));
    this.bend.addScaledVector(pole, poleStrength);
    this.bend.addScaledVector(this.axis, -this.bend.dot(this.axis));
    if (this.bend.lengthSq() < 1e-8) return;
    this.bend.normalize();

    const along = (upperLength * upperLength - lowerLength * lowerLength + reach * reach) / (2 * reach);
    const height = Math.sqrt(Math.max(0, upperLength * upperLength - along * along));
    this.desiredElbow.copy(this.origin).addScaledVector(this.axis, along).addScaledVector(this.bend, height);
    this.desiredPaw.copy(this.origin).addScaledVector(this.axis, reach);
    this.rotateToward(this.shoulder, this.elbow, this.origin, this.desiredElbow, weight);
    this.forearm.getWorldPosition(this.elbow);
    this.foot.getWorldPosition(this.paw);
    this.rotateToward(this.forearm, this.paw, this.elbow, this.desiredPaw, weight);
  }

  private rotateToward(joint: Object3D, endpoint: Vector3, origin: Vector3, target: Vector3, weight: number): void {
    if (!joint.parent) return;
    joint.parent.getWorldQuaternion(this.parentRotation).invert();
    this.currentDirection.subVectors(endpoint, origin).normalize().applyQuaternion(this.parentRotation);
    this.desiredDirection.subVectors(target, origin).normalize().applyQuaternion(this.parentRotation);
    this.delta.setFromUnitVectors(this.currentDirection, this.desiredDirection).slerp(this.identity, 1 - weight);
    joint.quaternion.premultiply(this.delta);
  }

  private readonly identity = new Quaternion();
}
