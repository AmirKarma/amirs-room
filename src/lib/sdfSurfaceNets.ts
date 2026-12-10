import * as THREE from 'three';

export type SdfFn = (x: number, y: number, z: number) => number;
export type ColorFn = (x: number, y: number, z: number, nx: number, ny: number, nz: number, ao: number) => [number, number, number];

/** Polynomial smooth minimum (organic clay blend between two SDF shapes) */
export function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Smooth subtraction: carves shape `cut` out of `base` with radius `k` */
export function ssub(base: number, cut: number, k: number): number {
  const h = Math.max(k - Math.abs(-cut - base), 0) / k;
  return Math.max(base, -cut) + h * h * k * 0.25;
}

/** Smooth intersection of two SDFs */
export function smax(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

/** Ellipsoid SDF (approximate, well-behaved for smooth blending) */
export function sdEllipsoid(
  px: number, py: number, pz: number,
  cx: number, cy: number, cz: number,
  rx: number, ry: number, rz: number
): number {
  const dx = (px - cx) / rx;
  const dy = (py - cy) / ry;
  const dz = (pz - cz) / rz;
  const k0 = Math.hypot(dx, dy, dz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.hypot(dx / rx, dy / ry, dz / rz);
  return (k0 * (k0 - 1.0)) / k1;
}

/** Tapered rounded capsule SDF from A(ax,ay,az) radius rA to B(bx,by,bz) radius rB */
export function sdTaperedCapsule(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  rA: number, rB: number
): number {
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const denom = bax * bax + bay * bay + baz * baz;
  const t = denom > 1e-8 ? Math.max(0, Math.min(1, (pax * bax + pay * bay + paz * baz) / denom)) : 0;
  const dx = pax - bax * t;
  const dy = pay - bay * t;
  const dz = paz - baz * t;
  const r = rA + (rB - rA) * t;
  return Math.hypot(dx, dy, dz) - r;
}

const CUBE_EDGES: readonly [number, number][] = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const CORNER_OFFSETS: readonly [number, number, number][] = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];

export interface SurfaceNetsOptions {
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
  step: number;
  sdf: SdfFn;
  colorFn: ColorFn;
  smoothIterations?: number;
}

/**
 * Extracts a clean, watertight, Taubin-smoothed organic BufferGeometry with
 * analytic crevice AO and soft vertex colors from any 3D Signed Distance Field.
 */
export function buildSurfaceNetsGeometry(opts: SurfaceNetsOptions): THREE.BufferGeometry {
  const { boundsMin, boundsMax, step, sdf, colorFn, smoothIterations = 4 } = opts;
  const nx = Math.ceil((boundsMax[0] - boundsMin[0]) / step) + 1;
  const ny = Math.ceil((boundsMax[1] - boundsMin[1]) / step) + 1;
  const nz = Math.ceil((boundsMax[2] - boundsMin[2]) / step) + 1;

  const grid = new Float32Array(nx * ny * nz);
  const gIdx = (x: number, y: number, z: number) => (z * ny + y) * nx + x;

  for (let z = 0; z < nz; z++) {
    const wz = boundsMin[2] + z * step;
    for (let y = 0; y < ny; y++) {
      const wy = boundsMin[1] + y * step;
      for (let x = 0; x < nx; x++) {
        const wx = boundsMin[0] + x * step;
        grid[gIdx(x, y, z)] = sdf(wx, wy, wz);
      }
    }
  }

  const cxCount = nx - 1;
  const cyCount = ny - 1;
  const czCount = nz - 1;
  const cellVert = new Int32Array(cxCount * cyCount * czCount).fill(-1);
  const cIdx = (x: number, y: number, z: number) => (z * cyCount + y) * cxCount + x;

  const verts: number[] = [];
  const cornerVals = new Float32Array(8);

  // 1. Place one smooth dual vertex inside every sign-changing cell
  for (let z = 0; z < czCount; z++) {
    for (let y = 0; y < cyCount; y++) {
      for (let x = 0; x < cxCount; x++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const [ox, oy, oz] = CORNER_OFFSETS[c];
          const v = grid[gIdx(x + ox, y + oy, z + oz)];
          cornerVals[c] = v;
          if (v < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;

        let sx = 0, sy = 0, sz = 0, count = 0;
        for (let e = 0; e < 12; e++) {
          const [a, b] = CUBE_EDGES[e];
          const va = cornerVals[a];
          const vb = cornerVals[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = va / (va - vb);
          const oa = CORNER_OFFSETS[a];
          const ob = CORNER_OFFSETS[b];
          sx += oa[0] + (ob[0] - oa[0]) * t;
          sy += oa[1] + (ob[1] - oa[1]) * t;
          sz += oa[2] + (ob[2] - oa[2]) * t;
          count++;
        }
        if (count === 0) continue;

        const inv = 1 / count;
        cellVert[cIdx(x, y, z)] = verts.length / 3;
        verts.push(
          boundsMin[0] + (x + sx * inv) * step,
          boundsMin[1] + (y + sy * inv) * step,
          boundsMin[2] + (z + sz * inv) * step
        );
      }
    }
  }

  // 2. Emit outward-oriented quads across every sign-changing grid edge
  const indices: number[] = [];
  const pushQuad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) {
      indices.push(a, d, c, a, c, b);
    } else {
      indices.push(a, b, c, a, c, d);
    }
  };

  for (let z = 1; z < czCount; z++) {
    for (let y = 1; y < cyCount; y++) {
      for (let x = 1; x < cxCount; x++) {
        const v0 = grid[gIdx(x, y, z)];
        const in0 = v0 < 0;

        // X-edge: (x, y, z) -> (x+1, y, z)
        const inX = grid[gIdx(x + 1, y, z)] < 0;
        if (in0 !== inX) {
          pushQuad(
            cellVert[cIdx(x, y - 1, z - 1)],
            cellVert[cIdx(x, y, z - 1)],
            cellVert[cIdx(x, y, z)],
            cellVert[cIdx(x, y - 1, z)],
            !in0
          );
        }

        // Y-edge: (x, y, z) -> (x, y+1, z)
        const inY = grid[gIdx(x, y + 1, z)] < 0;
        if (in0 !== inY) {
          pushQuad(
            cellVert[cIdx(x - 1, y, z - 1)],
            cellVert[cIdx(x - 1, y, z)],
            cellVert[cIdx(x, y, z)],
            cellVert[cIdx(x, y, z - 1)],
            !in0
          );
        }

        // Z-edge: (x, y, z) -> (x, y, z+1)
        const inZ = grid[gIdx(x, y, z + 1)] < 0;
        if (in0 !== inZ) {
          pushQuad(
            cellVert[cIdx(x - 1, y - 1, z)],
            cellVert[cIdx(x, y - 1, z)],
            cellVert[cIdx(x, y, z)],
            cellVert[cIdx(x - 1, y, z)],
            !in0
          );
        }
      }
    }
  }

  // 3. Taubin volume-preserving smoothing (eliminates voxel faceting cleanly)
  const vCount = verts.length / 3;
  const pos = new Float32Array(verts);
  if (smoothIterations > 0 && vCount > 0) {
    const neighbors: number[][] = Array.from({ length: vCount }, () => []);
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      neighbors[a].push(b, c);
      neighbors[b].push(a, c);
      neighbors[c].push(a, b);
    }
    const tmp = new Float32Array(pos.length);
    const smoothPass = (factor: number) => {
      for (let i = 0; i < vCount; i++) {
        const nb = neighbors[i];
        if (nb.length === 0) {
          tmp[i * 3] = pos[i * 3];
          tmp[i * 3 + 1] = pos[i * 3 + 1];
          tmp[i * 3 + 2] = pos[i * 3 + 2];
          continue;
        }
        let ax = 0, ay = 0, az = 0;
        for (let k = 0; k < nb.length; k++) {
          const ni = nb[k] * 3;
          ax += pos[ni];
          ay += pos[ni + 1];
          az += pos[ni + 2];
        }
        const inv = 1 / nb.length;
        const bx = pos[i * 3], by = pos[i * 3 + 1], bz = pos[i * 3 + 2];
        tmp[i * 3] = bx + (ax * inv - bx) * factor;
        tmp[i * 3 + 1] = by + (ay * inv - by) * factor;
        tmp[i * 3 + 2] = bz + (az * inv - bz) * factor;
      }
      pos.set(tmp);
    };

    for (let it = 0; it < smoothIterations; it++) {
      smoothPass(0.5);
      smoothPass(-0.52);
    }
  }

  // 4. Analytic SDF normals + soft crevice AO + painterly vertex colors
  const colors = new Float32Array(vCount * 3);
  const eps = step * 0.45;
  for (let i = 0; i < vCount; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];

    const gx = sdf(x + eps, y, z) - sdf(x - eps, y, z);
    const gy = sdf(x, y + eps, z) - sdf(x, y - eps, z);
    const gz = sdf(x, y, z + eps) - sdf(x, y, z - eps);
    const glen = Math.hypot(gx, gy, gz) || 1;
    const nx = gx / glen, ny = gy / glen, nz = gz / glen;

    // 2-tap SDF crevice AO (softly shades under belly, leg creases, eye sockets & chin)
    const d1 = 0.014;
    const d2 = 0.032;
    const occ1 = Math.max(0, d1 - sdf(x + nx * d1, y + ny * d1, z + nz * d1)) / d1;
    const occ2 = Math.max(0, d2 - sdf(x + nx * d2, y + ny * d2, z + nz * d2)) / d2;
    const ao = Math.max(0.76, 1.0 - (occ1 * 0.16 + occ2 * 0.12));

    const [r, g, b] = colorFn(x, y, z, nx, ny, nz, ao);
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
