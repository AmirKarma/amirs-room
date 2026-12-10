import * as THREE from 'three';
import type { LiliAction } from '../components/illustrations/LiliCat';
import {
  buildSurfaceNetsGeometry,
  sdEllipsoid,
  sdTaperedCapsule,
  smax,
  smin,
  ssub,
} from './sdfSurfaceNets';
import {
  LiliAnimationStateMachine,
  type LiliAnimState,
  type LiliPose,
} from './liliAnimationStateMachine';

export type { LiliAnimState };

export interface LiliCat3d {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  tailRoot: THREE.Group;
  tailSegments: THREE.Object3D[];
  anim: LiliAnimationStateMachine;
  getPettingPoints: (head: THREE.Vector3, back: THREE.Vector3) => void;
  setAnimState: (state: LiliAnimState, options?: { blendDuration?: number; returnState?: LiliAnimState }) => void;
  update: (t: number, dt: number, action: LiliAction, reduced: boolean, updateRig?: boolean) => void;
  dispose: () => void;
}

// Linear-space handcrafted calico palette (warm matte gouache / miniature clay tones)
const COL_CREAM = new THREE.Color('#F3E7D8');
const COL_CREAM_WARM = new THREE.Color('#EAD8C3');
const COL_GINGER = new THREE.Color('#CE7A42');
const COL_GINGER_HI = new THREE.Color('#DC8E55');
const COL_COCOA = new THREE.Color('#4B372D');
const COL_COCOA_HI = new THREE.Color('#60483B');
const COL_INNER_EAR = new THREE.Color('#E0A69B');
const COL_CHEEK_BLUSH = new THREE.Color('#E3A69A');
const COL_SOCKET_SHADE = new THREE.Color('#B89C88');

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Smooth 3D low-frequency organic domain warp (creates painterly irregular calico patch edges, zero scratches) */
function organicWarp(x: number, y: number, z: number): number {
  return (
    Math.sin(x * 16.5 + y * 9.2 + z * 11.4) * 0.012 +
    Math.cos(x * 9.8 - z * 17.3 + y * 13.1) * 0.009 +
    Math.sin(y * 23.0 + z * 8.5 - x * 12.0) * 0.005
  );
}

function mixRgb(
  a: [number, number, number],
  b: THREE.Color,
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b.r - a[0]) * k,
    a[1] + (b.g - a[1]) * k,
    a[2] + (b.b - a[2]) * k,
  ];
}

// ================= ANATOMICAL BIND-POSE BONE DEFINITIONS =================
// Indices:
// 0: pelvis, 1: spineMid, 2: chest, 3: neck
// 4: shoulderL, 5: elbowL, 6: wristL
// 7: shoulderR, 8: elbowR, 9: wristR
// 10: hipL, 11: kneeL, 12: ankleL
// 13: hipR, 14: kneeR, 15: ankleR
const BONE_PELVIS = 0;
const BONE_SPINE = 1;
const BONE_CHEST = 2;
const BONE_NECK = 3;
const BONE_SHOULDER_L = 4;
const BONE_ELBOW_L = 5;
const BONE_WRIST_L = 6;
const BONE_SHOULDER_R = 7;
const BONE_ELBOW_R = 8;
const BONE_WRIST_R = 9;
const BONE_HIP_L = 10;
const BONE_KNEE_L = 11;
const BONE_ANKLE_L = 12;
const BONE_HIP_R = 13;
const BONE_KNEE_R = 14;
const BONE_ANKLE_R = 15;

interface BoneSegment {
  boneIdx: number;
  ax: number; ay: number; az: number;
  bx: number; by: number; bz: number;
  sigma: number;
}

function distToSegment(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number
): number {
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const denom = bax * bax + bay * bay + baz * baz;
  const t = denom > 1e-8 ? Math.max(0, Math.min(1, (pax * bax + pay * bay + paz * baz) / denom)) : 0;
  return Math.hypot(pax - bax * t, pay - bay * t, paz - baz * t);
}

/**
 * Standing neutral feline bind-pose SDF:
 * Cleanly separates all 4 sculpted feline limbs from the belly so GPU skeletal skinning
 * deforms smoothly into sitting, lying, curled sleeping, stretching, grooming, and walking!
 */
function standingBodySdf(x: number, y: number, z: number): number {
  // Core spine, ribcage, chest, shoulders & graceful neck
  const ribcage = sdTaperedCapsule(x, y, z, -0.095, 0.136, 0, 0.072, 0.144, 0, 0.062, 0.058);
  const pelvis = sdEllipsoid(x, y, z, -0.105, 0.132, 0, 0.068, 0.056, 0.060);
  const chest = sdEllipsoid(x, y, z, 0.086, 0.138, 0, 0.056, 0.052, 0.048);
  const shoulders = sdEllipsoid(x, y, z, 0.082, 0.156, 0, 0.046, 0.036, 0.046);
  const neck = sdTaperedCapsule(x, y, z, 0.098, 0.152, 0, 0.136, 0.206, 0, 0.044, 0.036);

  let d = smin(ribcage, pelvis, 0.038);
  d = smin(d, chest, 0.034);
  d = smin(d, shoulders, 0.028);
  d = smin(d, neck, 0.026);

  const az = Math.abs(z);

  // Front legs (standing straight down to y=0, smoothly blended at shoulder & wrist)
  const upperArm = sdTaperedCapsule(x, y, az, 0.094, 0.128, 0.036, 0.088, 0.074, 0.040, 0.025, 0.019);
  const forearm = sdTaperedCapsule(x, y, az, 0.088, 0.074, 0.040, 0.096, 0.018, 0.040, 0.019, 0.015);
  const frontPaw = sdEllipsoid(x, y, az, 0.110, 0.012, 0.040, 0.024, 0.012, 0.017);
  let frontLeg = smin(upperArm, forearm, 0.012);
  frontLeg = smin(frontLeg, frontPaw, 0.010);
  d = smin(d, frontLeg, 0.020);

  // Hind legs (authentic feline Z-shape: hip -> forward stifle -> backward hock -> forward paw)
  const thigh = sdTaperedCapsule(x, y, az, -0.097, 0.124, 0.040, -0.075, 0.073, 0.048, 0.035, 0.022);
  const shin = sdTaperedCapsule(x, y, az, -0.075, 0.073, 0.048, -0.101, 0.018, 0.048, 0.021, 0.0145);
  const hindPaw = sdEllipsoid(x, y, az, -0.086, 0.012, 0.048, 0.024, 0.012, 0.017);
  let hindLeg = smin(thigh, shin, 0.012);
  hindLeg = smin(hindLeg, hindPaw, 0.010);
  d = smin(d, hindLeg, 0.024);

  // Clean flat paw contact at y = 0.0
  d = smax(d, -y, 0.005);

  return d;
}

/** Painterly matte calico coat color evaluated in standing bind-pose 3D space (zero scratches, zero seams) */
function standingBodyColorFn(
  x: number, y: number, z: number,
  _nx: number, ny: number, _nz: number,
  ao: number
): [number, number, number] {
  const w = organicWarp(x, y, z);
  const wx = x + w;
  const wy = y + w * 0.7;
  const wz = z - w * 0.9;

  // Base warm cream with subtle belly warmth
  const bellyWarmth = smoothstep(0.06, -0.04, ny) * 0.3;
  let rgb: [number, number, number] = mixRgb([COL_CREAM.r, COL_CREAM.g, COL_CREAM.b], COL_CREAM_WARM, bellyWarmth);

  // Keep lower legs & paws cleanly cream
  const aboveSocks = smoothstep(0.065, 0.115, y);

  // 1. Warm ginger calico saddle across mid-back, left flank & shoulder
  const g1 = Math.hypot((wx - 0.010) / 0.112, (wy - 0.172) / 0.078, (wz - 0.026) / 0.086);
  const g2 = Math.hypot((wx - 0.068) / 0.068, (wy - 0.168) / 0.064, (wz + 0.032) / 0.056);
  const g3 = Math.hypot((wx + 0.095) / 0.065, (wy - 0.105) / 0.054, (wz - 0.054) / 0.048);
  const gingerMask = Math.max(
    smoothstep(1.08, 0.72, g1),
    smoothstep(1.06, 0.70, g2) * 0.95,
    smoothstep(1.06, 0.68, g3)
  );
  const gingerAmt = gingerMask * aboveSocks;
  if (gingerAmt > 0.001) {
    const hi = smoothstep(0.14, 0.20, y) * 0.35;
    const gCol = mixRgb([COL_GINGER.r, COL_GINGER.g, COL_GINGER.b], COL_GINGER_HI, hi);
    rgb = [
      rgb[0] + (gCol[0] - rgb[0]) * gingerAmt,
      rgb[1] + (gCol[1] - rgb[1]) * gingerAmt,
      rgb[2] + (gCol[2] - rgb[2]) * gingerAmt,
    ];
  }

  // 2. Rich espresso-cocoa patch across rear pelvis & right thigh
  const c1 = Math.hypot((wx + 0.096) / 0.090, (wy - 0.158) / 0.076, (wz + 0.024) / 0.084);
  const c2 = Math.hypot((wx + 0.098) / 0.062, (wy - 0.102) / 0.052, (wz + 0.056) / 0.046);
  const cocoaMask = Math.max(smoothstep(1.06, 0.70, c1), smoothstep(1.05, 0.68, c2));
  const cocoaAmt = cocoaMask * aboveSocks;
  if (cocoaAmt > 0.001) {
    const hi = smoothstep(0.14, 0.20, y) * 0.28;
    const cCol = mixRgb([COL_COCOA.r, COL_COCOA.g, COL_COCOA.b], COL_COCOA_HI, hi);
    rgb = [
      rgb[0] + (cCol[0] - rgb[0]) * cocoaAmt,
      rgb[1] + (cCol[1] - rgb[1]) * cocoaAmt,
      rgb[2] + (cCol[2] - rgb[2]) * cocoaAmt,
    ];
  }

  return [rgb[0] * ao, rgb[1] * ao, rgb[2] * ao];
}

/** Computes smooth, cross-limb-isolated analytic skinIndex & skinWeight attributes for the unified sculpted body */
function applyBodySkinWeights(geo: THREE.BufferGeometry): void {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const vCount = pos.count;
  const skinIndices = new Uint16Array(vCount * 4);
  const skinWeights = new Float32Array(vCount * 4);

  const spineSegs: BoneSegment[] = [
    { boneIdx: BONE_PELVIS, ax: -0.155, ay: 0.132, az: 0, bx: -0.055, by: 0.135, bz: 0, sigma: 0.044 },
    { boneIdx: BONE_SPINE, ax: -0.055, ay: 0.135, az: 0, bx: 0.035, by: 0.140, bz: 0, sigma: 0.044 },
    { boneIdx: BONE_CHEST, ax: 0.035, ay: 0.140, az: 0, bx: 0.108, by: 0.148, bz: 0, sigma: 0.042 },
    { boneIdx: BONE_NECK, ax: 0.105, ay: 0.160, az: 0, bx: 0.138, by: 0.214, bz: 0, sigma: 0.032 },
  ];

  const frontLSegs: BoneSegment[] = [
    { boneIdx: BONE_CHEST, ax: 0.055, ay: 0.144, az: 0.015, bx: 0.094, by: 0.136, bz: 0.034, sigma: 0.028 },
    { boneIdx: BONE_SHOULDER_L, ax: 0.094, ay: 0.126, az: 0.038, bx: 0.088, by: 0.074, bz: 0.040, sigma: 0.022 },
    { boneIdx: BONE_ELBOW_L, ax: 0.088, ay: 0.074, az: 0.040, bx: 0.096, by: 0.020, bz: 0.040, sigma: 0.019 },
    { boneIdx: BONE_WRIST_L, ax: 0.096, ay: 0.016, az: 0.040, bx: 0.124, by: 0.010, bz: 0.040, sigma: 0.018 },
  ];

  const frontRSegs: BoneSegment[] = [
    { boneIdx: BONE_CHEST, ax: 0.055, ay: 0.144, az: -0.015, bx: 0.094, by: 0.136, bz: -0.034, sigma: 0.028 },
    { boneIdx: BONE_SHOULDER_R, ax: 0.094, ay: 0.126, az: -0.038, bx: 0.088, by: 0.074, bz: -0.040, sigma: 0.022 },
    { boneIdx: BONE_ELBOW_R, ax: 0.088, ay: 0.074, az: -0.040, bx: 0.096, by: 0.020, bz: -0.040, sigma: 0.019 },
    { boneIdx: BONE_WRIST_R, ax: 0.096, ay: 0.016, az: -0.040, bx: 0.124, by: 0.010, bz: -0.040, sigma: 0.018 },
  ];

  const hindLSegs: BoneSegment[] = [
    { boneIdx: BONE_PELVIS, ax: -0.110, ay: 0.138, az: 0.016, bx: -0.095, by: 0.130, bz: 0.038, sigma: 0.030 },
    { boneIdx: BONE_HIP_L, ax: -0.097, ay: 0.121, az: 0.044, bx: -0.075, by: 0.073, bz: 0.048, sigma: 0.024 },
    { boneIdx: BONE_KNEE_L, ax: -0.075, ay: 0.073, az: 0.048, bx: -0.101, by: 0.020, bz: 0.048, sigma: 0.020 },
    { boneIdx: BONE_ANKLE_L, ax: -0.101, ay: 0.016, az: 0.048, bx: -0.072, by: 0.010, bz: 0.048, sigma: 0.018 },
  ];

  const hindRSegs: BoneSegment[] = [
    { boneIdx: BONE_PELVIS, ax: -0.110, ay: 0.138, az: -0.016, bx: -0.095, by: 0.130, bz: -0.038, sigma: 0.030 },
    { boneIdx: BONE_HIP_R, ax: -0.097, ay: 0.121, az: -0.044, bx: -0.075, by: 0.073, bz: -0.048, sigma: 0.024 },
    { boneIdx: BONE_KNEE_R, ax: -0.075, ay: 0.073, az: -0.048, bx: -0.101, by: 0.020, bz: -0.048, sigma: 0.020 },
    { boneIdx: BONE_ANKLE_R, ax: -0.101, ay: 0.016, az: -0.048, bx: -0.072, by: 0.010, bz: -0.048, sigma: 0.018 },
  ];

  for (let i = 0; i < vCount; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    let segs: BoneSegment[];
    if (y < 0.125 && x > 0.025 && z > 0.008) {
      segs = frontLSegs;
    } else if (y < 0.125 && x > 0.025 && z < -0.008) {
      segs = frontRSegs;
    } else if (y < 0.125 && x < -0.025 && z > 0.010) {
      segs = hindLSegs;
    } else if (y < 0.125 && x < -0.025 && z < -0.010) {
      segs = hindRSegs;
    } else {
      segs = spineSegs;
    }

    let sum = 0;
    const rawW = [0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const s = segs[k];
      const d = distToSegment(x, y, z, s.ax, s.ay, s.az, s.bx, s.by, s.bz);
      const w = Math.exp(-(d * d) / (2 * s.sigma * s.sigma));
      rawW[k] = w;
      sum += w;
    }
    if (sum < 1e-8) {
      rawW[0] = 1;
      sum = 1;
    }

    for (let k = 0; k < 4; k++) {
      skinIndices[i * 4 + k] = segs[k].boneIdx;
      skinWeights[i * 4 + k] = rawW[k] / sum;
    }
  }

  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
}

/**
 * Refined sculpted feline head SDF (graceful cranium, cheeks, sloped nose bridge, twin whisker pads,
 * recessed eye sockets, and smooth neck skirt).
 */
function headSdf(x: number, y: number, z: number): number {
  const az = Math.abs(z);
  const cranium = sdEllipsoid(x, y, z, -0.004, 0.006, 0, 0.064, 0.056, 0.064);
  const cheeks = sdEllipsoid(x, y, az, 0.016, -0.012, 0.034, 0.044, 0.036, 0.034);
  const bridge = sdTaperedCapsule(x, y, z, 0.026, 0.016, 0, 0.074, -0.005, 0, 0.024, 0.014);
  const whiskerPad = sdEllipsoid(x, y, az, 0.062, -0.015, 0.015, 0.024, 0.016, 0.018);
  const chin = sdEllipsoid(x, y, z, 0.046, -0.028, 0, 0.022, 0.012, 0.018);
  const neckSkirt = sdTaperedCapsule(x, y, z, -0.008, -0.016, 0, -0.012, -0.046, 0, 0.040, 0.036);

  let d = smin(cranium, cheeks, 0.026);
  d = smin(d, bridge, 0.022);
  d = smin(d, whiskerPad, 0.016);
  d = smin(d, chin, 0.014);
  d = smin(d, neckSkirt, 0.022);

  // Smooth recessed orbital eye sockets
  const socket = sdEllipsoid(x, y, az, 0.056, 0.012, 0.029, 0.016, 0.014, 0.015);
  d = ssub(d, socket, 0.008);

  return d;
}

function headColorFn(
  x: number, y: number, z: number,
  _nx: number, _ny: number, _nz: number,
  ao: number
): [number, number, number] {
  const w = organicWarp(x * 1.4, y * 1.4, z * 1.4) * 0.7;
  const wx = x + w;
  const wy = y + w * 0.6;
  const wz = z - w * 0.8;

  let rgb: [number, number, number] = [COL_CREAM.r, COL_CREAM.g, COL_CREAM.b];

  const gDist = Math.hypot((wx - 0.002) / 0.072, (wy - 0.048) / 0.056, (wz - 0.042) / 0.058);
  const gingerAmt = smoothstep(1.06, 0.68, gDist) * smoothstep(-0.008, 0.020, y);
  if (gingerAmt > 0.001) rgb = mixRgb(rgb, COL_GINGER, gingerAmt);

  const cDist = Math.hypot((wx - 0.004) / 0.070, (wy - 0.048) / 0.054, (wz + 0.044) / 0.056);
  const cocoaAmt = smoothstep(1.06, 0.68, cDist) * smoothstep(-0.008, 0.020, y);
  if (cocoaAmt > 0.001) rgb = mixRgb(rgb, COL_COCOA, cocoaAmt);

  const az = Math.abs(z);
  const blushDist = Math.hypot((x - 0.046) / 0.026, (y + 0.014) / 0.018, (az - 0.036) / 0.022);
  const blushAmt = smoothstep(1.0, 0.35, blushDist) * 0.18;
  if (blushAmt > 0.001) rgb = mixRgb(rgb, COL_CHEEK_BLUSH, blushAmt);

  const sockDist = Math.hypot((x - 0.055) / 0.020, (y - 0.012) / 0.018, (az - 0.029) / 0.019);
  const sockAmt = smoothstep(1.05, 0.55, sockDist) * 0.24;
  if (sockAmt > 0.001) rgb = mixRgb(rgb, COL_SOCKET_SHADE, sockAmt);

  return [rgb[0] * ao, rgb[1] * ao, rgb[2] * ao];
}

/** 3D sculpted curved feline ear with rounded helix rim and concave dusty-rose inner ear */
function createSculpted3DEarGeometry(outerColor: THREE.Color): THREE.BufferGeometry {
  const earSdf = (x: number, y: number, z: number): number => {
    const bendX = x + Math.max(0, y) * 0.13;
    const outer = sdTaperedCapsule(bendX, y, z, 0, 0.004, 0, -0.004, 0.053, 0, 0.023, 0.0095);
    const flaredBase = sdEllipsoid(bendX, y, z, -0.002, 0.014, 0, 0.018, 0.022, 0.026);
    const shell = smin(outer, flaredBase, 0.014);
    const hollow = sdTaperedCapsule(bendX, y, z, 0.0155, 0.014, 0, 0.008, 0.042, 0, 0.015, 0.0058);
    return ssub(shell, hollow, 0.006);
  };

  const earColorFn = (
    _x: number, y: number, z: number,
    nx: number, _ny: number, _nz: number,
    ao: number
  ): [number, number, number] => {
    const innerMask =
      smoothstep(0.25, 0.72, nx) *
      smoothstep(0.020, 0.006, Math.abs(z)) *
      smoothstep(0.005, 0.016, y) *
      smoothstep(0.054, 0.038, y);
    const rgb = mixRgb([outerColor.r, outerColor.g, outerColor.b], COL_INNER_EAR, innerMask * 0.92);
    return [rgb[0] * ao, rgb[1] * ao, rgb[2] * ao];
  };

  return buildSurfaceNetsGeometry({
    boundsMin: [-0.032, -0.014, -0.034],
    boundsMax: [0.028, 0.072, 0.034],
    step: 0.0038,
    sdf: earSdf,
    colorFn: earColorFn,
    smoothIterations: 4,
  });
}

function createSubtleFelineEyeTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#33241B';
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const irisR = 44;

  const irisGrad = ctx.createRadialGradient(cx, cy + 4, 6, cx, cy, irisR);
  irisGrad.addColorStop(0.0, '#D8AF63');
  irisGrad.addColorStop(0.48, '#BC8840');
  irisGrad.addColorStop(0.84, '#7E5327');
  irisGrad.addColorStop(0.96, '#3F2B1D');
  irisGrad.addColorStop(1.0, '#2B1E16');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1D1511';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 13, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 250, 242, 0.85)';
  ctx.beginPath();
  ctx.arc(cx - 10, cy - 10, 5.2, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Continuous single-mesh 6-bone SkinnedMesh tail (zero segmentation, plush rounded tip) */
function createContinuousSkinnedTail(coatMat: THREE.Material): {
  tailRoot: THREE.Group;
  bones: THREE.Bone[];
  mesh: THREE.SkinnedMesh;
} {
  const boneCount = 6;
  const totalLen = 0.275;
  const segLen = totalLen / boneCount;

  const lengthSegs = 36;
  const radialSegs = 16;
  const positions: number[] = [];
  const colors: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= lengthSegs; i++) {
    const u = i / lengthSegs;
    const x = -u * totalLen;

    let r = 0.0195 * (1 - u * 0.48);
    if (u > 0.88) {
      const tipT = (u - 0.88) / 0.12;
      r *= Math.sqrt(Math.max(0.0001, 1 - tipT * tipT));
    }

    const bonePos = u * (boneCount - 1);
    const b0 = Math.min(boneCount - 1, Math.floor(bonePos));
    const b1 = Math.min(boneCount - 1, b0 + 1);
    const frac = bonePos - b0;

    const cocoaT = smoothstep(0.32, 0.64, u);
    const rgb = mixRgb([COL_GINGER.r, COL_GINGER.g, COL_GINGER.b], COL_COCOA, cocoaT);

    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const py = Math.sin(theta) * r;
      const pz = Math.cos(theta) * r;
      const shade = 0.90 + 0.10 * Math.max(0, Math.sin(theta) * 0.5 + 0.5);

      positions.push(x, py, pz);
      colors.push(rgb[0] * shade, rgb[1] * shade, rgb[2] * shade);
      skinIndices.push(b0, b1, 0, 0);
      skinWeights.push(1 - frac, frac, 0, 0);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const bones: THREE.Bone[] = [];
  for (let i = 0; i < boneCount; i++) {
    const bone = new THREE.Bone();
    bone.position.set(i === 0 ? 0 : -segLen, 0, 0);
    if (i > 0) bones[i - 1].add(bone);
    bones.push(bone);
  }

  const skeleton = new THREE.Skeleton(bones);
  const mesh = new THREE.SkinnedMesh(geo, coatMat);
  mesh.add(bones[0]);
  mesh.bind(skeleton);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const tailRoot = new THREE.Group();
  tailRoot.position.set(-0.088, 0.005, 0); // relative to pelvis bone!
  tailRoot.add(mesh);

  return { tailRoot, bones, mesh };
}

/**
 * Handcrafted 3D Lili the Calico Cat — Full Skeletal Animation Edition:
 * - Single seamless Surface-Nets sculpted SkinnedMesh body bound to a 16-bone feline skeleton
 * - Connected head, animated jaw + tongue (yawn/groom), curved blinking eyelids, independent 3D ears
 * - Seamless 6-bone SkinnedMesh tail parented to pelvis
 * - Reusable LiliAnimationStateMachine supporting sit, lie, sleep, wake_stretch, yawn, groom, and 4-legged walk
 */
export function createLiliCat3d(
  mTerracotta: THREE.Material,
  mWalnut: THREE.Material,
  mOchre: THREE.Material
): LiliCat3d {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();

  const mCoat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.0,
  });
  const mCreamSolid = new THREE.MeshStandardMaterial({
    color: '#F3E7D8',
    roughness: 0.93,
    metalness: 0.0,
  });
  const eyeTex = createSubtleFelineEyeTexture();
  const mEye = new THREE.MeshStandardMaterial({
    map: eyeTex,
    roughness: 0.36,
    metalness: 0.0,
  });
  const mNose = new THREE.MeshStandardMaterial({
    color: '#D88E88',
    roughness: 0.78,
    metalness: 0.0,
  });
  const mMouth = new THREE.MeshStandardMaterial({
    color: '#5C4438',
    roughness: 0.92,
    metalness: 0.0,
  });
  const mMouthInside = new THREE.MeshStandardMaterial({
    color: '#6E3B39',
    roughness: 0.85,
    metalness: 0.0,
  });
  const mTongue = new THREE.MeshStandardMaterial({
    color: '#E39A96',
    roughness: 0.65,
    metalness: 0.0,
  });
  const mWhisker = new THREE.MeshStandardMaterial({
    color: '#F2E9DD',
    roughness: 0.72,
    transparent: true,
    opacity: 0.68,
  });
  const mHeart = new THREE.MeshBasicMaterial({ color: '#D46E57' });

  // 1. Build 16-bone anatomical feline skeleton
  const bPelvis = new THREE.Bone(); bPelvis.position.set(-0.075, 0.135, 0);
  const bSpine = new THREE.Bone(); bSpine.position.set(0.070, 0.005, 0); bPelvis.add(bSpine);
  const bChest = new THREE.Bone(); bChest.position.set(0.075, 0.004, 0); bSpine.add(bChest);
  const bNeck = new THREE.Bone(); bNeck.position.set(0.048, 0.030, 0); bChest.add(bNeck);

  // Front Left (children of chest)
  const bShoulderL = new THREE.Bone(); bShoulderL.position.set(0.024, -0.018, 0.038); bChest.add(bShoulderL);
  const bElbowL = new THREE.Bone(); bElbowL.position.set(-0.006, -0.052, 0.002); bShoulderL.add(bElbowL);
  const bWristL = new THREE.Bone(); bWristL.position.set(0.008, -0.056, 0); bElbowL.add(bWristL);

  // Front Right (children of chest)
  const bShoulderR = new THREE.Bone(); bShoulderR.position.set(0.024, -0.018, -0.038); bChest.add(bShoulderR);
  const bElbowR = new THREE.Bone(); bElbowR.position.set(-0.006, -0.052, -0.002); bShoulderR.add(bElbowR);
  const bWristR = new THREE.Bone(); bWristR.position.set(0.008, -0.056, 0); bElbowR.add(bWristR);

  // Hind Left (children of pelvis)
  const bHipL = new THREE.Bone(); bHipL.position.set(-0.022, -0.014, 0.044); bPelvis.add(bHipL);
  const bKneeL = new THREE.Bone(); bKneeL.position.set(0.022, -0.048, 0.004); bHipL.add(bKneeL);
  const bAnkleL = new THREE.Bone(); bAnkleL.position.set(-0.026, -0.055, 0); bKneeL.add(bAnkleL);

  // Hind Right (children of pelvis)
  const bHipR = new THREE.Bone(); bHipR.position.set(-0.022, -0.014, -0.044); bPelvis.add(bHipR);
  const bKneeR = new THREE.Bone(); bKneeR.position.set(0.022, -0.048, -0.004); bHipR.add(bKneeR);
  const bAnkleR = new THREE.Bone(); bAnkleR.position.set(-0.026, -0.055, 0); bKneeR.add(bAnkleR);

  const bodyBones = [
    bPelvis, bSpine, bChest, bNeck,
    bShoulderL, bElbowL, bWristL,
    bShoulderR, bElbowR, bWristR,
    bHipL, bKneeL, bAnkleL,
    bHipR, bKneeR, bAnkleR,
  ];
  const bodySkeleton = new THREE.Skeleton(bodyBones);

  // 2. Sculpt unified standing feline body + apply isolated smooth skin weights
  const bodyGeo = buildSurfaceNetsGeometry({
    boundsMin: [-0.205, -0.008, -0.105],
    boundsMax: [0.195, 0.235, 0.105],
    step: 0.012,
    sdf: standingBodySdf,
    colorFn: standingBodyColorFn,
    smoothIterations: 4,
  });
  applyBodySkinWeights(bodyGeo);

  const bodyMesh = new THREE.SkinnedMesh(bodyGeo, mCoat);
  bodyMesh.add(bPelvis);
  bodyMesh.bind(bodySkeleton);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.frustumCulled = false;
  bodyGroup.add(bodyMesh);

  // 3. Sculpted Head attached directly to neck bone (coherent spine -> neck -> head motion!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0.022, 0.036, 0);
  bNeck.add(headGroup);

  const headGeo = buildSurfaceNetsGeometry({
    boundsMin: [-0.085, -0.072, -0.088],
    boundsMax: [0.102, 0.078, 0.088],
    step: 0.0068,
    sdf: headSdf,
    colorFn: headColorFn,
    smoothIterations: 4,
  });
  const headMesh = new THREE.Mesh(headGeo, mCoat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // 4. 3D Sculpted Curved Cupped Ears
  const earLGeo = createSculpted3DEarGeometry(COL_GINGER);
  const earLMesh = new THREE.Mesh(earLGeo, mCoat);
  earLMesh.castShadow = true;
  earLMesh.receiveShadow = true;
  const earL = new THREE.Group();
  earL.position.set(-0.004, 0.044, 0.036);
  earL.add(earLMesh);

  const earRGeo = createSculpted3DEarGeometry(COL_COCOA);
  const earRMesh = new THREE.Mesh(earRGeo, mCoat);
  earRMesh.castShadow = true;
  earRMesh.receiveShadow = true;
  const earR = new THREE.Group();
  earR.position.set(-0.004, 0.044, -0.036);
  earR.add(earRMesh);
  headGroup.add(earL, earR);

  // 5. Nose, resting feline smile, AND articulated lower jaw + tongue for yawning & grooming!
  const noseGeo = new THREE.SphereGeometry(0.0082, 12, 10);
  const nPos = noseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < nPos.count; i++) {
    const nx = nPos.getX(i) * 0.72;
    const ny = nPos.getY(i) * 0.68;
    const tri = ny < 0 ? 1 + (ny / 0.0082) * 0.36 : 1.05;
    const nz = nPos.getZ(i) * 1.15 * tri;
    nPos.setXYZ(i, nx, ny, nz);
  }
  noseGeo.computeVertexNormals();
  const noseMesh = new THREE.Mesh(noseGeo, mNose);
  noseMesh.position.set(0.084, -0.006, 0);
  headGroup.add(noseMesh);

  const mouthParts: THREE.BufferGeometry[] = [];
  const smileGroup = new THREE.Group();
  const philtrumCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0875, -0.010, 0),
    new THREE.Vector3(0.0865, -0.0175, 0),
  ]);
  const smileL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0865, -0.0175, 0),
    new THREE.Vector3(0.085, -0.0215, 0.0065),
    new THREE.Vector3(0.0805, -0.0195, 0.0135),
  ]);
  const smileR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0865, -0.0175, 0),
    new THREE.Vector3(0.085, -0.0215, -0.0065),
    new THREE.Vector3(0.0805, -0.0195, -0.0135),
  ]);
  for (const c of [philtrumCurve, smileL, smileR]) {
    const mg = new THREE.TubeGeometry(c, 8, 0.0009, 5, false);
    mouthParts.push(mg);
    smileGroup.add(new THREE.Mesh(mg, mMouth));
  }
  headGroup.add(smileGroup);

  // Articulated lower jaw + warm mouth cavity + pink tongue (hidden cleanly when jawOpen === 0)
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0.058, -0.020, 0);
  const jawMesh = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 10), mCreamSolid);
  jawMesh.scale.set(1.45, 0.56, 1.12);
  jawMesh.position.set(0.016, -0.004, 0);
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), mMouthInside);
  mouthCavity.scale.set(1.25, 0.78, 0.92);
  mouthCavity.position.set(0.014, 0.004, 0);
  const tongueMesh = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 10, 8), mTongue);
  tongueMesh.scale.set(1.55, 0.34, 0.78);
  tongueMesh.position.set(0.020, 0.004, 0);
  jawPivot.add(jawMesh, mouthCavity, tongueMesh);
  jawPivot.visible = false;
  headGroup.add(jawPivot);

  // 6. Smaller recessed semi-matte eyes + smooth curved blinking eyelids
  const buildEye = (side: 1 | -1) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(0.055, 0.012, side * 0.029);
    eyePivot.rotation.y = -side * 0.16;

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.0124, 16, 12), mEye);
    eyeball.scale.set(0.76, 0.98, 1.0);
    eyePivot.add(eyeball);

    // Smooth cream eyelid shell hugging the cornea + subtle closed lash line on its lower edge
    const lidPivot = new THREE.Group();
    const lidCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.0133, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      mCreamSolid
    );
    lidCap.scale.set(0.78, 1.0, 1.02);
    // Thin horizontal lash rim sitting at the equator (y=0) of the upper hemisphere cap
    const lashRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.0132, 0.00085, 6, 14, Math.PI * 0.72),
      mMouth
    );
    lashRim.rotation.x = Math.PI / 2;
    lashRim.rotation.z = -Math.PI * 0.36;
    lidPivot.add(lidCap, lashRim);
    eyePivot.add(lidPivot);

    return { eyePivot, lidPivot };
  };
  const eyeL = buildEye(1);
  const eyeR = buildEye(-1);
  headGroup.add(eyeL.eyePivot, eyeR.eyePivot);

  // 7. Delicate curved whiskers
  const whiskerGeos: THREE.BufferGeometry[] = [];
  for (const side of [1, -1] as const) {
    const rows = [
      { y0: -0.012, y1: -0.008, z1: 0.076, x1: 0.064 },
      { y0: -0.017, y1: -0.020, z1: 0.082, x1: 0.058 },
      { y0: -0.022, y1: -0.032, z1: 0.072, x1: 0.052 },
    ];
    for (const r of rows) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.068, r.y0, side * 0.022),
        new THREE.Vector3((0.068 + r.x1) * 0.52, (r.y0 + r.y1) * 0.5 + 0.002, side * (0.022 + r.z1) * 0.52),
        new THREE.Vector3(r.x1, r.y1, side * r.z1),
      ]);
      const wg = new THREE.TubeGeometry(curve, 8, 0.00065, 5, false);
      whiskerGeos.push(wg);
      headGroup.add(new THREE.Mesh(wg, mWhisker));
    }
  }

  // 8. Continuous 6-bone skinned tail parented directly to pelvis bone!
  const { tailRoot, bones: tailBones, mesh: tailMesh } = createContinuousSkinnedTail(mCoat);
  bPelvis.add(tailRoot);

  // 9. Preserved interactive props (treat bowl, yarn ball, affection heart)
  const bowl = new THREE.Group();
  bowl.position.set(0.28, 0.026, 0);
  const bowlCup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.052, 14), mTerracotta);
  const bowlFood = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.01, 12), mWalnut);
  bowlFood.position.y = 0.024;
  bowl.add(bowlCup, bowlFood);
  bowl.visible = false;

  const yarn = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), mOchre);
  yarn.position.set(0.30, 0.062, 0.05);
  yarn.visible = false;

  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), mHeart);
  heart.position.set(0.14, 0.39, 0);
  heart.visible = false;

  group.add(bodyGroup, bowl, yarn, heart);

  // 10. Reusable Animation State Machine
  const anim = new LiliAnimationStateMachine();

  const applyPoseToRig = (pose: LiliPose) => {
    // Pelvis root
    bPelvis.position.set(-0.075 + pose.pelvisPosX, pose.pelvisPosY, pose.pelvisPosZ);
    bPelvis.rotation.set(pose.pelvisRot.x, pose.pelvisRot.y, pose.pelvisRot.z);

    // Spine, chest (with subtle breathing expansion) & neck
    bSpine.rotation.set(pose.spineMidRot.x, pose.spineMidRot.y, pose.spineMidRot.z);
    bChest.rotation.set(pose.chestRot.x, pose.chestRot.y, pose.chestRot.z);
    bChest.scale.set(1, pose.breathScaleY, pose.breathScaleZ);
    bNeck.rotation.set(pose.neckRot.x, pose.neckRot.y + pose.gazeYaw * .32, pose.neckRot.z + pose.gazePitch * .28);
    headGroup.rotation.set(pose.headRot.x, pose.headRot.y + pose.gazeYaw * .68, pose.headRot.z + pose.gazePitch * .72);

    // Front legs
    bShoulderL.rotation.set(pose.frontL.upperX, pose.frontL.upperY, pose.frontL.upperZ);
    bElbowL.rotation.z = pose.frontL.midZ;
    bWristL.rotation.z = pose.frontL.pawZ;

    bShoulderR.rotation.set(pose.frontR.upperX, pose.frontR.upperY, pose.frontR.upperZ);
    bElbowR.rotation.z = pose.frontR.midZ;
    bWristR.rotation.z = pose.frontR.pawZ;

    // Hind legs
    bHipL.rotation.set(pose.hindL.upperX, pose.hindL.upperY, pose.hindL.upperZ);
    bKneeL.rotation.z = pose.hindL.midZ;
    bAnkleL.rotation.z = pose.hindL.pawZ;

    bHipR.rotation.set(pose.hindR.upperX, pose.hindR.upperY, pose.hindR.upperZ);
    bKneeR.rotation.z = pose.hindR.midZ;
    bAnkleR.rotation.z = pose.hindR.pawZ;

    // 6-bone continuous tail
    for (let i = 0; i < 6; i++) {
      tailBones[i].rotation.y = pose.tailY[i];
      tailBones[i].rotation.z = pose.tailZ[i];
    }

    // Ears
    earL.rotation.set(pose.earLRot.x, pose.earLRot.y, pose.earLRot.z);
    earR.rotation.set(pose.earRRot.x, pose.earRRot.y, pose.earRRot.z);

    // Eyelids: +Y upper cap rotates around Z from +0.42 (tucked back/open) down to -1.48 (peacefully closed over +X cornea!)
    const lidRotZ = 0.42 - pose.eyeClosed * 1.90;
    eyeL.lidPivot.rotation.z = lidRotZ;
    eyeR.lidPivot.rotation.z = lidRotZ;
    eyeL.lidPivot.visible = pose.eyeClosed > 0.04;
    eyeR.lidPivot.visible = pose.eyeClosed > 0.04;

    // Articulated jaw + tongue for yawning & paw-licking
    const mouthOpen = pose.jawOpen > 0.03;
    jawPivot.visible = mouthOpen;
    smileGroup.visible = !mouthOpen;
    if (mouthOpen) {
      jawPivot.rotation.z = -pose.jawOpen * 0.72;
      tongueMesh.visible = pose.tongueOut > 0.05;
      tongueMesh.position.x = 0.018 + pose.tongueOut * 0.011;
      tongueMesh.rotation.z = -pose.tongueOut * 0.38;
    }
  };

  // Apply initial resting pose immediately so frame 0 is grounded
  applyPoseToRig(anim.update(0.016, false));

  const update = (t: number, dt: number, action: LiliAction, reduced: boolean, updateRig = true) => {
    anim.setInteractionAction(action);
    const pose = anim.update(dt, reduced);
    if (!updateRig) return;
    applyPoseToRig(pose);

    // Interactive props
    bowl.visible = action === 'feed';
    yarn.visible = action === 'play';
    if (yarn.visible) {
      yarn.position.z = 0.05 + (reduced ? 0 : Math.sin(t * 2.1) * 0.05);
    }
    heart.visible = action === 'pet';
    if (heart.visible) {
      heart.position.y = 0.38 + (reduced ? 0 : Math.sin(t * 1.8) * 0.022);
    }
  };

  const setAnimState = (
    state: LiliAnimState,
    options?: { blendDuration?: number; returnState?: LiliAnimState }
  ) => {
    anim.setState(state, options);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    bodySkeleton.dispose();
    tailMesh.skeleton.dispose();
    mouthParts.forEach((g) => g.dispose());
    whiskerGeos.forEach((g) => g.dispose());
    eyeTex.dispose();
    mCoat.dispose();
    mCreamSolid.dispose();
    mEye.dispose();
    mNose.dispose();
    mMouth.dispose();
    mMouthInside.dispose();
    mTongue.dispose();
    mWhisker.dispose();
    mHeart.dispose();
  };

  return {
    group,
    bodyGroup,
    headGroup,
    earL,
    earR,
    tailRoot,
    tailSegments: tailBones,
    anim,
    getPettingPoints(head, back) {
      headGroup.getWorldPosition(head);
      head.y += .035;
      bSpine.getWorldPosition(back);
      back.y += .045;
    },
    setAnimState,
    update,
    dispose,
  };
}
