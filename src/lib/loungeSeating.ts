import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Pad = 'chair' | 'stool';
const signedPower = (x: number, power: number) => Math.sign(x) * Math.pow(Math.abs(x), power);

// Side profile of one upholstered shell, from the rolled front lip to the shoulders.
// The same surface and textile coordinates continue through the seat-to-back bend.
const profile = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.477, 0.446),
  new THREE.Vector3(0, 0.450, 0.200),
  new THREE.Vector3(0, 0.445, -0.010),
  new THREE.Vector3(0, 0.474, -0.150),
  new THREE.Vector3(0, 0.575, -0.236),
  new THREE.Vector3(0, 0.752, -0.280),
  new THREE.Vector3(0, 1.040, -0.340),
  new THREE.Vector3(0, 1.333, -0.414),
]);

function cushionPoint(pad: Pad, angle: number, latitude: number) {
  const ring = Math.pow(Math.max(0, Math.cos(latitude)), 0.62);
  const x = signedPower(Math.cos(angle), 0.54) * ring;
  const s = signedPower(Math.sin(angle), 0.48) * ring;
  const face = Math.sin(latitude);
  const top = Math.max(0, face);
  const thickness = signedPower(face, 0.63);
  if (pad === 'stool') {
    const hollow = Math.exp(-((x / 0.55) ** 4 + (s / 0.57) ** 4));
    return new THREE.Vector3(x * 0.329, 0.345 + 0.105 * thickness
      + top * (0.03 - 0.085 * hollow) + 0.024 * x * x, -0.257 * s);
  }

  const t = (s + 1) / 2;
  const point = profile.getPointAt(t);
  const tangent = profile.getTangentAt(t);
  const back = THREE.MathUtils.smoothstep(t, 0.42, 0.63);
  const row = (t - 0.74) / 0.26 + 0.06 * x + 0.07 * x * x;
  const center = Math.exp(-((x / 0.43) ** 4));
  const seam = Math.exp(-(((Math.abs(x) - 0.39 - 0.025 * s) / 0.095) ** 2));
  const bolster = Math.exp(-(((Math.abs(x) - 0.68) / 0.29) ** 2));
  const channels = Math.exp(-(((row + 0.34) / 0.11) ** 2)) + Math.exp(-(((row - 0.29) / 0.1) ** 2));
  const lumbar = Math.exp(-(((row + 0.64) / 0.29) ** 2));
  const bend = Math.exp(-(((t - 0.43) / 0.14) ** 2));
  const loft = (0.14 - 0.056 * bend) * thickness + top * (
    0.056 * x * x - 0.045 * seam + back * (0.085 * bolster + center * (0.045 * lumbar - 0.052 * channels)));
  point.x = x * (0.462 - 0.015 * back);
  point.y += -tangent.z * loft + 0.035 * Math.max(0, s) ** 3 * (bolster - 0.6 * seam);
  point.z += tangent.y * loft;
  return point;
}

function createCushion(pad: Pad) {
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  const rings = pad === 'chair' ? 54 : 34, slices = 80;
  for (let j = 0; j <= rings; j++) {
    const latitude = (j / rings - 0.5) * Math.PI;
    for (let i = 0; i <= slices; i++) {
      const angle = i / slices * Math.PI * 2;
      const p = cushionPoint(pad, angle, latitude);
      positions.push(p.x, p.y, p.z);
      const longitudinal = signedPower(Math.sin(angle), 0.48) * Math.pow(Math.max(0, Math.cos(latitude)), 0.62);
      const along = pad === 'chair' ? longitudinal * profile.getLength() / 2 : p.z + p.y * 0.10;
      uvs.push(p.x * 5, (along + 0.018 * p.x * p.x + 0.006 * Math.cos(latitude)) * 6);
      if (j < rings && i < slices) {
        const a = j * (slices + 1) + i, b = a + slices + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function pedestal(stool: boolean) {
  const height = stool ? 0.28 : 0.39;
  const stem = new THREE.CylinderGeometry(0.030, 0.038, height - 0.075, 12);
  stem.translate(0, (height + 0.075) / 2, 0);
  const blades = [stem.toNonIndexed()];
  const span = stool ? 0.27 : 0.37;
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    const pos = blade.getAttribute('position');
    for (let v = 0; v < pos.count; v++) {
      const t = pos.getZ(v) + 0.5;
      pos.setXYZ(v, pos.getX(v) * (0.056 - t * 0.022),
        0.096 - t * 0.059 + pos.getY(v) * (0.057 - t * 0.031), t * span);
    }
    blade.rotateY(i * Math.PI / 2 + 0.58);
    blade.computeVertexNormals();
    blades.push(blade);
  }
  return mergeGeometries(blades);
}

export function createLoungeSeating() {
  // A small woven swatch: soft crowns, narrow furrows and irregular flecks of pile.
  // Bake the variation once so the render loop only samples the existing map.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const ctx = tile.getContext('2d')!;
  const pixels = ctx.createImageData(64, 64);
  const widths = [9, 8, 10, 9, 10, 9, 9];
  let start = 0;
  let seed = 173;
  for (const width of widths) {
    for (let dy = 0; dy < width; dy++) {
      for (let x = 0; x < 64; x++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const nap = seed / 4294967296 - 0.5;
        const phase = (dy + 0.35 + 0.32 * Math.sin(x * Math.PI / 32 + start)) / width;
        const pile = Math.abs(Math.sin(Math.PI * phase)) ** 0.54;
        const value = 182 + 46 * pile + 17 * nap;
        const offset = (64 * (start + dy) + x) * 4;
        pixels.data.set([value, value, value, 255], offset);
      }
    }
    start += width;
  }
  ctx.putImageData(pixels, 0, 0);
  const weave = new THREE.CanvasTexture(tile);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  const fabric = new THREE.MeshStandardMaterial({ color: '#818966', map: weave,
    bumpMap: weave, bumpScale: 0.0007, roughness: 1 });
  const metal = new THREE.MeshStandardMaterial({color: '#27282a', roughness: 0.54, metalness: 0.36});
  const chair = new THREE.Group(), stool = new THREE.Group();
  chair.add(new THREE.Mesh(createCushion('chair'), fabric));
  stool.add(new THREE.Mesh(createCushion('stool'), fabric));
  chair.add(new THREE.Mesh(pedestal(false), metal));
  stool.add(new THREE.Mesh(pedestal(true), metal));
  for (const group of [chair, stool]) group.children.forEach(child => {
    child.castShadow = child.receiveShadow = true;
  });
  function dispose() {
    for (const group of [chair, stool]) group.children.forEach(m => (m as THREE.Mesh).geometry.dispose());
    fabric.dispose(); metal.dispose(); weave.dispose();
  }
  return {chair, stool, dispose};
}
