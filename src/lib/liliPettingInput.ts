import * as THREE from 'three';
import type { LiliCat3d } from './liliCat3d';

type Contact = 'head' | 'back';

interface Options {
  canvas: HTMLCanvasElement;
  camera: THREE.Camera;
  cat: LiliCat3d;
  occluders: THREE.Object3D[];
  available: () => boolean;
  allowRotation: (allowed: boolean) => void;
  notice: (yaw: number, pitch: number) => void;
  stroke: (contact: Contact, yaw: number, pitch: number) => void;
}

export function createLiliPettingInput({ canvas, camera, cat, occluders, available, allowRotation, notice, stroke }: Options) {
  const ray = new THREE.Raycaster();
  const head = new THREE.Sphere(new THREE.Vector3(), .10);
  const back = new THREE.Sphere(new THREE.Vector3(), .125);
  const nearHead = new THREE.Sphere(head.center, .20);
  const pointer = new THREE.Vector2();
  const hits: THREE.Intersection[] = [];
  const hit = new THREE.Vector3();
  const otherHit = new THREE.Vector3();
  const localOffset = new THREE.Vector3();
  const inverse = new THREE.Quaternion();
  const pointers = new Set<number>();
  let ownedPointer: number | null = null;
  let consumedPointer: number | null = null;
  let movedWhileOwned = false;
  let multi = false;
  let lastX = 0;
  let lastY = 0;
  let lastSample = 0;
  let lastStroke = 0;
  let lastContact: Contact | null = null;
  let traveled = 0;

  function contactAt(x: number, y: number, awareness: boolean): Contact | 'near' | null {
    if (!available()) return null;

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointer.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, camera);
    cat.getPettingPoints(head.center, back.center);
    const headHit = ray.ray.intersectSphere(head, hit);
    const backHit = ray.ray.intersectSphere(back, otherHit);
    let point: THREE.Vector3;
    let contact: Contact | 'near';
    if (headHit && (!backHit || hit.distanceToSquared(ray.ray.origin) <= otherHit.distanceToSquared(ray.ray.origin))) {
      point = hit;
      contact = 'head';
    } else if (backHit) {
      point = otherHit;
      contact = 'back';
    } else if (awareness && ray.ray.intersectSphere(nearHead, hit)) {
      point = hit;
      contact = 'near';
    } else {
      return null;
    }

    // Only raycast foreground furniture after the tiny head/back volumes were hit.
    ray.far = Math.max(0, point.distanceTo(ray.ray.origin) - .025);
    hits.length = 0;
    ray.intersectObjects(occluders, false, hits);
    if (hits.some(({ object }) => {
      for (let node: THREE.Object3D | null = object; node; node = node.parent) {
        if (!node.visible) return false;
      }
      return true;
    })) return null;

    cat.group.getWorldQuaternion(inverse).invert();
    ray.ray.closestPointToPoint(contact === 'back' ? back.center : head.center, localOffset);
    localOffset.sub(contact === 'back' ? back.center : head.center).applyQuaternion(inverse);
    return contact;
  }

  function resetSample() {
    lastContact = null;
    lastSample = 0;
    traveled = 0;
  }

  function release() {
    ownedPointer = null;
    allowRotation(true);
    resetSample();
  }

  function down(event: PointerEvent) {
    consumedPointer = null;
    pointers.add(event.pointerId);
    if (pointers.size > 1) {
      multi = true;
      release();
      return;
    }
    if (!event.isPrimary || event.button !== 0 || event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return;
    const contact = contactAt(event.clientX, event.clientY, false);
    if (contact !== 'head' && contact !== 'back') return;
    ownedPointer = event.pointerId;
    movedWhileOwned = false;
    lastContact = contact;
    lastX = event.clientX;
    lastY = event.clientY;
    lastSample = performance.now();
    allowRotation(false);
  }

  function move(event: PointerEvent) {
    if (multi || !available()) return;
    const owned = ownedPointer === event.pointerId;
    const hover = event.pointerType !== 'touch' && event.buttons === 0;
    if (!owned && !hover) return;
    const now = performance.now();
    if (now - lastSample < 30) return;

    const contact = contactAt(event.clientX, event.clientY, hover);
    const distance = Math.hypot(event.clientX - lastX, event.clientY - lastY);
    const interval = now - lastSample;
    const gentle = interval < 260 && distance <= Math.max(6, interval * .55);
    if (owned && distance > (event.pointerType === 'touch' ? 8 : 2)) movedWhileOwned = true;

    if (contact) {
      const yaw = -localOffset.z * 2.8;
      const pitch = localOffset.y * 1.7;
      if (hover) notice(yaw, pitch);
      if (contact !== 'near' && lastContact && gentle) {
        traveled += distance;
        if (traveled >= (event.pointerType === 'touch' ? 8 : 6) && now - lastStroke >= 145) {
          traveled = 0;
          lastStroke = now;
          stroke(contact, yaw, pitch);
        }
      } else {
        traveled = 0;
      }
    } else {
      traveled = 0;
    }
    lastContact = contact === 'near' ? null : contact;
    lastX = event.clientX;
    lastY = event.clientY;
    lastSample = now;
  }

  function up(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (!pointers.size) multi = false;
    if (ownedPointer !== event.pointerId) return;
    if (movedWhileOwned) consumedPointer = event.pointerId;
    release();
  }

  function leave() {
    if (ownedPointer === null) resetSample();
  }

  function cancel() {
    pointers.clear();
    multi = false;
    consumedPointer = null;
    release();
  }

  canvas.addEventListener('pointerdown', down, true);
  canvas.addEventListener('pointermove', move, true);
  canvas.addEventListener('pointerup', up, true);
  canvas.addEventListener('pointercancel', up, true);
  canvas.addEventListener('pointerleave', leave);
  window.addEventListener('blur', cancel);

  return {
    cancel,
    consumed(pointerId: number) {
      if (consumedPointer !== pointerId) return false;
      consumedPointer = null;
      return true;
    },
    projectPoints() {
      cat.getPettingPoints(head.center, back.center);
      const rect = canvas.getBoundingClientRect();
      const project = (point: THREE.Vector3) => {
        point.project(camera);
        return [(point.x * .5 + .5) * rect.width + rect.left, (.5 - point.y * .5) * rect.height + rect.top];
      };
      return { head: project(head.center), back: project(back.center) };
    },
    dispose() {
      cancel();
      canvas.removeEventListener('pointerdown', down, true);
      canvas.removeEventListener('pointermove', move, true);
      canvas.removeEventListener('pointerup', up, true);
      canvas.removeEventListener('pointercancel', up, true);
      canvas.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', cancel);
    },
  };
}
