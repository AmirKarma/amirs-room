import * as T from 'three';

/** A camera-facing thread in room coordinates. Its edges and core share one draw. */
export function createShelfSilk() {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(24), 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  const shaded = new T.Color('#5b453e');
  const glint = new T.Color('#f4e9cb');
  const bands = [-1, -.40, .40, 1];
  geometry.setAttribute('color', new T.Float32BufferAttribute([
    ...bands.flatMap((_, i) => (i === 0 || i === 3 ? shaded : glint).toArray()),
    ...bands.flatMap((_, i) => (i === 0 || i === 3 ? shaded : glint).toArray()),
  ], 3));
  geometry.setIndex([0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7]);
  const material = new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide, transparent: true, forceSinglePass: true,
    depthWrite: false, toneMapped: false,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Collectible silk line';
  mesh.visible = false;
  mesh.frustumCulled = false;
  const axis = new T.Vector3(), viewer = new T.Vector3(), side = new T.Vector3(), point = new T.Vector3();
  return {
    mesh,
    update(wrist: T.Vector3, anchor: T.Vector3, camera: T.Camera, tension: number) {
      axis.subVectors(anchor, wrist);
      viewer.lerpVectors(wrist, anchor, .5).negate().add(camera.position);
      side.crossVectors(axis, viewer);
      if (side.lengthSq() < 1e-8) side.crossVectors(axis, camera.up);
      const halfWidth = T.MathUtils.clamp(viewer.length() * .00078, .004, .011);
      side.normalize().multiplyScalar(halfWidth);
      for (let i = 0; i < bands.length; i++) {
        point.copy(wrist).addScaledVector(side, bands[i]);
        positions.setXYZ(i, point.x, point.y, point.z);
        point.copy(anchor).addScaledVector(side, bands[i] * .72);
        positions.setXYZ(i + 4, point.x, point.y, point.z);
      }
      material.opacity = tension * .94;
      positions.needsUpdate = true;
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
