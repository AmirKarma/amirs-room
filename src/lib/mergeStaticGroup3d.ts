import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface MergeStaticOptions {
  /** Subtrees or individual meshes that animate or must remain separate. */
  exclude?: Iterable<THREE.Object3D>;
  /** Called for each newly created merged BufferGeometry so callers can dispose it on teardown. */
  onGeometry?: (geo: THREE.BufferGeometry) => void;
}

/**
 * Safely merges static meshes inside a Three.js Group by shared material and shadow/render state.
 * Preserves world/local transforms, normals, UVs, and material properties identically while
 * dramatically reducing WebGL draw calls.
 */
export function mergeStaticGroup3d(root: THREE.Object3D, options: MergeStaticOptions = {}): number {
  const excluded = new Set<THREE.Object3D>(options.exclude ?? []);
  const isExcluded = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== root) {
      if (excluded.has(cur)) return true;
      cur = cur.parent;
    }
    return excluded.has(root);
  };

  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const relMatrix = new THREE.Matrix4();

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    renderOrder: number;
    meshes: THREE.Mesh[];
  }

  const buckets = new Map<string, Bucket>();

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj instanceof THREE.SkinnedMesh || obj instanceof THREE.InstancedMesh) return;
    if (isExcluded(obj)) return;
    if (Array.isArray(obj.material) || !obj.material) return;
    if (!obj.geometry?.attributes?.position) return;

    const key = `${obj.material.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${obj.renderOrder}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: obj.material,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        renderOrder: obj.renderOrder,
        meshes: [],
      };
      buckets.set(key, bucket);
    }
    bucket.meshes.push(obj);
  });

  let savedDrawCalls = 0;

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;

    const prepared: THREE.BufferGeometry[] = [];
    let anyHasUv = false;
    for (const mesh of bucket.meshes) {
      if (mesh.geometry.attributes.uv) anyHasUv = true;
    }

    let ok = true;
    for (const mesh of bucket.meshes) {
      const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      relMatrix.multiplyMatrices(invRoot, mesh.matrixWorld);
      geo.applyMatrix4(relMatrix);

      if (!geo.attributes.normal) geo.computeVertexNormals();
      if (anyHasUv && !geo.attributes.uv) {
        const count = geo.attributes.position.count;
        geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }

      // Keep only standard attributes so mergeGeometries never fails on mismatched extras
      for (const attrName of Object.keys(geo.attributes)) {
        if (attrName !== 'position' && attrName !== 'normal' && !(anyHasUv && attrName === 'uv')) {
          geo.deleteAttribute(attrName);
        }
      }
      geo.morphAttributes = {};
      prepared.push(geo);
    }

    const merged = ok ? mergeGeometries(prepared, false) : null;
    for (const g of prepared) g.dispose();
    if (!merged) continue;

    options.onGeometry?.(merged);
    const mergedMesh = new THREE.Mesh(merged, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.renderOrder = bucket.renderOrder;
    mergedMesh.name = 'merged-static';

    // Preserve hotspot tag if all merged meshes shared the same hotspot
    const firstHotspot = bucket.meshes[0].userData?.hotspot;
    if (firstHotspot && bucket.meshes.every((m) => m.userData?.hotspot === firstHotspot)) {
      mergedMesh.userData.hotspot = firstHotspot;
    }

    for (const mesh of bucket.meshes) {
      mesh.removeFromParent();
    }
    root.add(mergedMesh);
    savedDrawCalls += bucket.meshes.length - 1;
  }

  return savedDrawCalls;
}
