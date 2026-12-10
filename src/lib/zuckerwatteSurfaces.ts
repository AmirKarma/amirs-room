import { Matrix3, Raycaster, Vector3, type Mesh, type Object3D } from 'three';
import type { LiliSurfaceType } from './liliNavGraph';

export type ZuckerwatteHeight = (surface: LiliSurfaceType, x: number, z: number) => number | undefined;

interface Support {
  meshes: Object3D[];
  low: number;
  high: number;
}

/** Sample actual room surfaces on demand and share cached values between navigation and posing. */
export function createZuckerwatteSurfaces(
  floor: Mesh, rug: Mesh, bed: Object3D, chair: Object3D, stool: Object3D, sill: Mesh,
): ZuckerwatteHeight {
  const supports: Record<LiliSurfaceType, Support> = {
    floor: { meshes: [floor, rug], low: -.01, high: .065 },
    bed: { meshes: [bed], low: .51, high: .74 },
    chair: { meshes: [chair.children[0]], low: .47, high: .68 },
    stool: { meshes: [stool.children[0]], low: .34, high: .51 },
    window: { meshes: [sill], low: .91, high: 1.01 },
  };
  const cache = new Map<LiliSurfaceType, Map<string, number | undefined>>();
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  const normal = new Vector3();
  const normalMatrix = new Matrix3();
  const grid = .035;
  for (const [surface, support] of Object.entries(supports)) {
    cache.set(surface as LiliSurfaceType, new Map());
    for (const mesh of support.meshes) mesh.updateWorldMatrix(true, true);
  }

  function read(surface: LiliSurfaceType, ix: number, iz: number): number | undefined {
    const values = cache.get(surface)!;
    const key = `${ix}/${iz}`;
    if (values.has(key)) return values.get(key);
    const { meshes, low, high } = supports[surface];
    ray.ray.origin.set(ix * grid, high, iz * grid);
    ray.far = high - low;
    const hit = ray.intersectObjects(meshes, true).find(result => {
      if (!result.face) return false;
      normalMatrix.getNormalMatrix(result.object.matrixWorld);
      return normal.copy(result.face.normal).applyNormalMatrix(normalMatrix).y > .32;
    });
    const height = hit?.point.y;
    values.set(key, height);
    return height;
  }

  return (surface, x, z) => {
    const ix = Math.floor(x / grid), iz = Math.floor(z / grid);
    const dx = x / grid - ix, dz = z / grid - iz;
    const a = read(surface, ix, iz), b = read(surface, ix + 1, iz);
    const c = read(surface, ix, iz + 1), d = read(surface, ix + 1, iz + 1);
    if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
      return (a * (1 - dx) + b * dx) * (1 - dz) + (c * (1 - dx) + d * dx) * dz;
    }
    return (dz < .5 ? (dx < .5 ? a : b) : (dx < .5 ? c : d));
  };
}
