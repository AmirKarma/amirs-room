import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createNotebookRibbon } from './notebookRibbon';
import type { NotebookPageGrip, NotebookTurnFrame } from './notebookApproach';

/**
 * Handcrafted 3D Physical Notebook ("Pages & Fragments") for Amir's Room
 *
 * Designed to rest naturally on the oak writing desk and open cinematically
 * when approached:
 *  - Dark navy-blue woven cloth hardcover with slightly worn rounded edges,
 *    blind-debossed frame, and realistic stitched spine
 *  - Visible stacked warm-ivory paper block layers with stepped fore-edges
 *  - Gracefully curved open left & right pages dipping into the center spine
 *  - Olive woven ribbon bookmark draping onto the oak desk
 *  - Soft grounded contact shadow beneath the hardcover
 *  - Animated hinged front cover (0 = closed on desk, 1 = open spread)
 *  - Deforming 3D curved page-turn sheet with corner lift, natural arc & moving shadow
 */

export const NB_PAGE_W = 0.168;
export const NB_PAGE_D = 0.236;
export const NB_SPREAD_W = NB_PAGE_W * 2;
const BOARD_W = NB_PAGE_W + 0.018;
const BOARD_D = NB_PAGE_D + 0.022;
const BOARD_H = 0.008;
const BLOCK_H = 0.015;
const PAGE_SURFACE_Y = BOARD_H + BLOCK_H + 0.0025;

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createNavyClothCoverTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 340;
  const col = document.createElement('canvas');
  col.width = w;
  col.height = h;
  const ctx = col.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = w;
  bump.height = h;
  const bctx = bump.getContext('2d')!;

  // Rich dark navy bookcloth base
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#29384e');
  grad.addColorStop(0.5, '#202a3c');
  grad.addColorStop(1, '#151d2b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // Fine woven bookbinder's linen warp & weft
  const rng = makeRng(2917);
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(210, 224, 240, 0.045)' : 'rgba(6, 10, 18, 0.085)';
    ctx.fillRect(0, y, w, 1);
    bctx.fillStyle = y % 4 === 0 ? 'rgba(160,160,160,0.35)' : 'rgba(95,95,95,0.35)';
    bctx.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(210, 224, 240, 0.04)' : 'rgba(6, 10, 18, 0.075)';
    ctx.fillRect(x, 0, 1, h);
    bctx.fillStyle = x % 4 === 0 ? 'rgba(155,155,155,0.3)' : 'rgba(100,100,100,0.3)';
    bctx.fillRect(x, 0, 1, h);
  }

  // Subtle natural cloth wear & soft patina along edges and corners
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(195, 208, 224, 0.032)' : 'rgba(8, 12, 20, 0.045)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 6, 1 + rng() * 3);
  }
  const edgeWear = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, h * 0.62);
  edgeWear.addColorStop(0, 'rgba(255, 255, 255, 0)');
  edgeWear.addColorStop(0.84, 'rgba(140, 158, 180, 0.04)');
  edgeWear.addColorStop(1, 'rgba(190, 198, 206, 0.13)');
  ctx.fillStyle = edgeWear;
  ctx.fillRect(0, 0, w, h);

  // Subtle blind-debossed cover frame & muted warm-gold monogram accent
  ctx.strokeStyle = 'rgba(10, 16, 26, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(208, 186, 144, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(21, 21, w - 42, h - 42);

  // Tiny delicate debossed star/pen emblem in upper center of cover
  ctx.strokeStyle = 'rgba(214, 192, 148, 0.34)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.34 - 10);
  ctx.lineTo(w * 0.5, h * 0.34 + 10);
  ctx.moveTo(w * 0.5 - 10, h * 0.34);
  ctx.lineTo(w * 0.5 + 10, h * 0.34);
  ctx.stroke();

  // Subtle horizontal debossed title rule
  ctx.fillStyle = 'rgba(214, 192, 148, 0.28)';
  ctx.fillRect(w * 0.34, h * 0.43, w * 0.32, 2);
  ctx.fillRect(w * 0.41, h * 0.46, w * 0.18, 1.5);

  // Subtle spine hinge crease groove on left edge
  const crease = ctx.createLinearGradient(12, 0, 26, 0);
  crease.addColorStop(0, 'rgba(6, 10, 18, 0.38)');
  crease.addColorStop(0.5, 'rgba(6, 10, 18, 0.18)');
  crease.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = crease;
  ctx.fillRect(12, 0, 14, h);

  ctx.font = '17px Georgia';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bfa375';
  ctx.fillText('Pages & Fragments', w / 2, h * 0.56);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createEndpaperTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EFE4CC';
  ctx.fillRect(0, 0, w, h);

  const rng = makeRng(5123);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(176, 156, 124, 0.12)' : 'rgba(255, 252, 244, 0.18)';
    ctx.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIvoryPageTexture(side: 'left' | 'right' | 'turning'): THREE.CanvasTexture {
  const w = 384;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Warm ivory cotton paper base
  ctx.fillStyle = side === 'turning' ? '#f5ebda' : '#faf1e1';
  ctx.fillRect(0, 0, w, h);

  // Subtle organic paper grain & fibers
  const rng = makeRng(side === 'left' ? 7301 : side === 'right' ? 7309 : 7321);
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(184, 162, 130, 0.13)' : 'rgba(255, 253, 246, 0.22)';
    ctx.fillRect(rng() * w, rng() * h, 1.5 + rng() * 5.5, 1);
  }

  // Soft warm age tint along outer deckle margins
  const marginTint = ctx.createLinearGradient(
    side === 'left' ? 0 : w,
    0,
    side === 'left' ? 42 : w - 42,
    0
  );
  marginTint.addColorStop(0, 'rgba(182, 156, 118, 0.22)');
  marginTint.addColorStop(1, 'rgba(182, 156, 118, 0)');
  ctx.fillStyle = marginTint;
  ctx.fillRect(0, 0, w, h);

  // Spine gutter curvature shadow
  const gutterX0 = side === 'left' ? w : 0;
  const gutterX1 = side === 'left' ? w - 68 : 68;
  const gutter = ctx.createLinearGradient(gutterX0, 0, gutterX1, 0);
  gutter.addColorStop(0, 'rgba(64, 48, 32, 0.34)');
  gutter.addColorStop(0.28, 'rgba(92, 70, 48, 0.14)');
  gutter.addColorStop(1, 'rgba(92, 70, 48, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createStackedPaperEdgesTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#eee3d1';
  ctx.fillRect(0, 0, 64, 128);
  const rng = makeRng(841);
  for (let y = 2; y < 128; y += 2 + rng() * 2) {
    ctx.fillStyle = `rgba(130, 110, 82, ${.13 + rng() * .23})`;
    ctx.fillRect(0, y, 64, .5 + rng() * .6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 22, 128, 128, 124);
  g.addColorStop(0, 'rgba(32, 22, 14, 0.46)');
  g.addColorStop(0.65, 'rgba(32, 22, 14, 0.24)');
  g.addColorStop(1, 'rgba(32, 22, 14, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Curved single-side open page surface (x in [0, +NB_PAGE_W] for right, [-NB_PAGE_W, 0] for left)
 * Dips naturally into the spine crease at x = 0 and arches smoothly across the page.
 */
function buildCurvedHalfPageGeometry(side: 'left' | 'right'): THREE.BufferGeometry {
  const segX = 18;
  const segZ = 6;
  const geo = new THREE.PlaneGeometry(NB_PAGE_W, NB_PAGE_D, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const offsetX = side === 'right' ? NB_PAGE_W * 0.5 : -NB_PAGE_W * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + offsetX;
    const nx = Math.abs(x) / NB_PAGE_W; // 0 at spine -> 1 at outer fore-edge
    // Authentic spine dip + gentle organic arch
    const arch = Math.sin(Math.pow(nx, 0.68) * Math.PI) * 0.0095 + Math.pow(nx, 0.55) * 0.0045;
    const z = pos.getZ(i);
    const edgeRipple = Math.sin(z * 54 + nx * 9) * Math.pow(nx, 3) * .00055;
    pos.setXYZ(i, x, arch + edgeRipple, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Deformable curved turning-page geometry (u in [0..1] from spine to outer edge, v in [-0.5..0.5] along Z).
 * Updated in place without allocations during page turns!
 */
function createTurningPageMesh(front: THREE.Material, back: THREE.Material) {
  const segU = 26;
  const segV = 12;
  const geo = new THREE.PlaneGeometry(NB_PAGE_W, NB_PAGE_D, segU, segV);
  geo.rotateX(-Math.PI / 2);

  const positions = geo.attributes.position as THREE.BufferAttribute;
  const normals = geo.attributes.normal as THREE.BufferAttribute;
  positions.setUsage(THREE.DynamicDrawUsage);
  normals.setUsage(THREE.DynamicDrawUsage);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, PAGE_SURFACE_Y, 0), Math.hypot(NB_PAGE_W, NB_PAGE_D / 2) + .025);

  geo.addGroup(0, geo.index!.count, 0);
  geo.addGroup(0, geo.index!.count, 1);
  const mesh = new THREE.Mesh(geo, [front, back]);
  mesh.visible = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const restHeights = Array.from({ length: segU + 1 }, (_, col) => {
    const u = col / segU;
    return Math.sin(Math.pow(u, .68) * Math.PI) * .0095 + Math.pow(u, .55) * .0045;
  });
  const step = NB_PAGE_W / segU;
  const segments = restHeights.slice(1).map((height, col) => {
    const rise = height - restHeights[col];
    return { span: Math.hypot(step, rise), tilt: Math.atan2(rise, step) };
  });

  function deform(progress: number, direction: 1 | -1, grip?: NotebookPageGrip) {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    if (p <= 0.002 || p >= 0.998) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;

    // Smooth ease in-out for physical paper inertia
    const bendEnv = Math.sin(p * Math.PI);
    const pull = Math.sin(Math.PI * THREE.MathUtils.smoothstep(p, 0, .64));
    const gripStrength = grip?.strength ?? 0;

    for (let row = 0; row <= segV; row++) {
      const alongSpine = row / segV;
      const v = alongSpine - .5;
      const gripDistance = alongSpine - (grip?.row ?? 1);
      const localPull = gripStrength * Math.exp(-11 * gripDistance * gripDistance);
      const vertical = grip?.vertical ?? 0;
      let x = 0;
      let lift = 0;
      // Let the held part track a vertical pull without pushing either end past the paper stack.
      const shear = .023 * vertical * localPull * Math.sin(Math.PI * alongSpine);
      const diagonalStep = bendEnv * (shear - .005 * alongSpine) / segU;
      for (let col = 0; col <= segU; col++) {
        if (col > 0) {
          // Integrate the sheet tangent along its width so the free edge keeps its length.
          const mid = (col - .5) / segU;
          const diagonal = (v + .5) * THREE.MathUtils.smoothstep(mid, .12, 1);
          const eased = THREE.MathUtils.smoothstep(p + bendEnv * .075 * diagonal, 0, 1);
          const feed = THREE.MathUtils.lerp(eased, p, gripStrength * .72);
          const handBend = localPull * bendEnv * (.55 - vertical * .42) * mid * mid;
          const peel = pull * (.12 + diagonal * .95) * mid * mid + handBend;
          const roll = bendEnv * .53 * Math.sin(mid * Math.PI * 1.25);
          const angle = THREE.MathUtils.clamp(feed * Math.PI + peel - roll, 0, Math.PI);
          const theta = direction === 1 ? angle : Math.PI - angle;
          const { span, tilt } = segments[col - 1];
          const tangent = theta + Math.cos(theta) * tilt;
          const spanInPlane = Math.sqrt(span * span - diagonalStep * diagonalStep);
          x += Math.cos(tangent) * spanInPlane;
          lift += Math.sin(tangent) * spanInPlane;
        }
        const z = v * NB_PAGE_D + col * diagonalStep;
        positions.setXYZ(row * (segU + 1) + col, x, PAGE_SURFACE_Y + lift, z);
      }
    }
    positions.needsUpdate = true;
    geo.computeVertexNormals();
  }

  return { mesh, geo, deform };
}

export interface Notebook3dHandle {
  group: THREE.Group;
  setOpenProgress: (progress: number) => void;
  setPageTurn: NotebookTurnFrame;
  getRibbonWorldPoint: (out: THREE.Vector3) => THREE.Vector3;
  pulseRibbon: () => void;
  updateRibbon: (now: number) => void;
  getReadingPageWorldCorners: (out: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]) => void;
  getSpreadWorldCorners: (out: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]) => void;
  getSpreadWorldCenter: (out: THREE.Vector3) => THREE.Vector3;
  getSpreadBasis: () => { right: THREE.Vector3; forward: THREE.Vector3; up: THREE.Vector3 };
  dispose: () => void;
}

export function createNotebook3d(): Notebook3dHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { geometries.push(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T): T => { materials.push(m); return m; };
  const trackTex = <T extends THREE.Texture>(t: T): T => { textures.push(t); return t; };

  const castRec = (m: THREE.Mesh, cast = true, receive = true) => {
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  };

  const coverTex = createNavyClothCoverTexture();
  trackTex(coverTex.map);
  trackTex(coverTex.bumpMap);
  const endpaperTex = trackTex(createEndpaperTexture());
  const leftPageTex = trackTex(createIvoryPageTexture('left'));
  const rightPageTex = trackTex(createIvoryPageTexture('right'));
  const turnPageTex = trackTex(createIvoryPageTexture('turning'));
  let printedTurn: Record<keyof NonNullable<Parameters<NotebookTurnFrame>[2]>, THREE.CanvasTexture> | undefined;
  let printedContents: THREE.Texture | undefined;
  const pageEdgeTex = trackTex(createStackedPaperEdgesTexture());
  const shadowTex = trackTex(createSoftContactShadowTexture());

  const mNavyCover = trackMat(
    new THREE.MeshStandardMaterial({
      map: coverTex.map,
      bumpMap: coverTex.bumpMap,
      bumpScale: 0.0018,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const mNavySpine = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#162538',
      bumpMap: coverTex.bumpMap,
      bumpScale: 0.0015,
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const mEndpaper = trackMat(
    new THREE.MeshStandardMaterial({
      map: endpaperTex,
      roughness: 0.92,
    })
  );
  const mLeftPage = trackMat(
    new THREE.MeshStandardMaterial({
      map: leftPageTex,
      roughness: 0.92,
      side: THREE.DoubleSide,
    })
  );
  const mRightPage = trackMat(
    new THREE.MeshStandardMaterial({
      map: rightPageTex,
      roughness: 0.92,
      side: THREE.DoubleSide,
    })
  );
  const mTurningPage = trackMat(
    new THREE.MeshStandardMaterial({
      map: turnPageTex,
      roughness: 0.93,
      side: THREE.FrontSide,
    })
  );
  const mPageBack = trackMat(mTurningPage.clone());
  mPageBack.side = THREE.BackSide;
  const mPageEdges = trackMat(
    new THREE.MeshStandardMaterial({
      map: pageEdgeTex,
      roughness: 0.9,
    })
  );
  const mContactShadow = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  const mTurnShadow = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const mBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#CFA158',
      roughness: 0.3,
      metalness: 0.74,
    })
  );
  const mPenGrip = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2B2826',
      roughness: 0.44,
      metalness: 0.34,
    })
  );

  const mPenLacquer = trackMat(new THREE.MeshStandardMaterial({ color: '#131b27', roughness: .34, metalness: .15 }));
  const mPenSlit = trackMat(new THREE.MeshBasicMaterial({ color: '#28201b' }));

  // Root group positioned at desk local (0.37, TOP_Y, 0.13), rotation.y = -0.17
  const group = new THREE.Group();
  group.name = 'AmirPhysicalNotebook';

  // Inner book pivot so the closed book sits centered nicely and opens cleanly into a balanced spread
  const bookBody = new THREE.Group();
  group.add(bookBody);

  // Soft contact shadow directly on the oak desk
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(BOARD_W * 2.22, BOARD_D * 1.18)), mContactShadow);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.0008, 0.004);
  bookBody.add(contactShadow);

  // --- RIGHT (BACK) HARDCOVER BOARD (stays resting on the desk) ---
  const backBoard = castRec(
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(BOARD_W, BOARD_H, BOARD_D, 3, 0.0036)), mNavySpine)
  );
  backBoard.position.set(BOARD_W * 0.5, BOARD_H * 0.5, 0);
  bookBody.add(backBoard);

  // Rounded stitched cloth spine along x = 0
  const spineCore = castRec(
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.022, BOARD_H + 0.004, BOARD_D + 0.002, 3, 0.004)), mNavySpine)
  );
  spineCore.position.set(0, (BOARD_H + 0.004) * 0.5, 0);
  bookBody.add(spineCore);

  // --- RIGHT STACKED IVORY PAPER BLOCK (3 subtly stepped layers for realistic paper thickness!) ---
  const rightBlockBase = castRec(
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(NB_PAGE_W, BLOCK_H * 0.55, NB_PAGE_D, 2, 0.0014)), mPageEdges)
  );
  rightBlockBase.position.set(NB_PAGE_W * 0.5 + 0.002, BOARD_H + BLOCK_H * 0.275, 0);
  bookBody.add(rightBlockBase);

  const rightBlockTop = castRec(
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(NB_PAGE_W - 0.003, BLOCK_H * 0.48, NB_PAGE_D - 0.002, 2, 0.0012)), mPageEdges)
  );
  rightBlockTop.position.set(NB_PAGE_W * 0.5, BOARD_H + BLOCK_H * 0.74, 0);
  bookBody.add(rightBlockTop);

  // Curved top surface of the right open page
  const rightPageSurface = castRec(
    new THREE.Mesh(trackGeo(buildCurvedHalfPageGeometry('right')), mRightPage),
    false,
    true
  );
  rightPageSurface.position.set(0, BOARD_H + BLOCK_H + 0.0005, 0);
  bookBody.add(rightPageSurface);

  // --- HINGED FRONT COVER GROUP (pivots around spine x = 0, y = BOARD_H + BLOCK_H) ---
  // At openProgress = 0: rotation.z = 0 (lies closed on top of right page block)
  // At openProgress = 1: rotation.z = Math.PI (swung open flat to the left on the desk!)
  const frontCoverPivot = new THREE.Group();
  frontCoverPivot.position.set(0, BOARD_H + BLOCK_H * 0.5, 0);
  bookBody.add(frontCoverPivot);

  const frontGeometry = trackGeo(new RoundedBoxGeometry(BOARD_W, BOARD_H, BOARD_D, 3, .0036));
  // Box face groups are ordered +X, -X, +Y, -Y, +Z, -Z. Only the outside top is stamped.
  const outside = frontGeometry.groups[2];
  frontGeometry.clearGroups();
  frontGeometry.addGroup(0, outside.start, 0);
  frontGeometry.addGroup(outside.start, outside.count, 1);
  const outsideEnd = outside.start + outside.count;
  frontGeometry.addGroup(outsideEnd, frontGeometry.attributes.position.count - outsideEnd, 0);
  const frontBoard = castRec(new THREE.Mesh(frontGeometry, [mNavySpine, mNavyCover]));
  frontBoard.position.set(BOARD_W * 0.5, BLOCK_H * 0.5 + BOARD_H * 0.5, 0);
  frontCoverPivot.add(frontBoard);

  // Warm cream endpaper glued inside the front cover (inset slightly so dark navy cloth rim frames both sides symmetrically!)
  const frontEndpaper = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(NB_PAGE_W - 0.004, NB_PAGE_D - 0.004)), mEndpaper);
  frontEndpaper.rotation.x = Math.PI / 2; // faces downward when closed, upward when opened 180 deg!
  frontEndpaper.position.set(NB_PAGE_W * 0.5 + 0.002, BLOCK_H * 0.5 - .0006, 0);
  frontCoverPivot.add(frontEndpaper);

  // --- LEFT STACKED IVORY PAPER BLOCK & CURVED PAGE (emerges smoothly as cover opens!) ---
  const leftPagesGroup = new THREE.Group();
  bookBody.add(leftPagesGroup);

  const leftBlockBase = castRec(
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(NB_PAGE_W, BLOCK_H * 0.55, NB_PAGE_D, 2, 0.0014)), mPageEdges)
  );
  leftBlockBase.position.set(-NB_PAGE_W * 0.5 - 0.002, BOARD_H + BLOCK_H * 0.275, 0);
  leftPagesGroup.add(leftBlockBase);

  const leftBlockTop = castRec(
    new THREE.Mesh(trackGeo(new RoundedBoxGeometry(NB_PAGE_W - 0.003, BLOCK_H * 0.48, NB_PAGE_D - 0.002, 2, 0.0012)), mPageEdges)
  );
  leftBlockTop.position.set(-NB_PAGE_W * 0.5, BOARD_H + BLOCK_H * 0.74, 0);
  leftPagesGroup.add(leftBlockTop);

  const leftPageSurface = castRec(
    new THREE.Mesh(trackGeo(buildCurvedHalfPageGeometry('left')), mLeftPage),
    false,
    true
  );
  leftPageSurface.position.set(0, BOARD_H + BLOCK_H + 0.0005, 0);
  leftPagesGroup.add(leftPageSurface);

  const ribbon = createNotebookRibbon(shadowTex);
  bookBody.add(ribbon.group);

  // --- DEFORMING 3D CURVED TURNING PAGE & MOVING CAST SHADOW ---
  const turningPage = createTurningPageMesh(mTurningPage, mPageBack);
  trackGeo(turningPage.geo);
  bookBody.add(turningPage.mesh);

  const turnShadowMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(NB_PAGE_W * 1.3, NB_PAGE_D * .97)), mTurnShadow);
  turnShadowMesh.rotation.x = -Math.PI / 2;
  turnShadowMesh.position.set(0, PAGE_SURFACE_Y + .014, 0);
  turnShadowMesh.visible = false;
  bookBody.add(turnShadowMesh);

  // The barrel and section share an axis; the nib is a thin, curved metal shoulder.
  const penGroup = new THREE.Group();
  penGroup.name = 'FountainPen';
  penGroup.position.set(BOARD_W + .038, .006, .016);
  penGroup.rotation.y = .22;
  const penAxis = (profile: [number, number][], material: THREE.Material) => {
    const geometry = trackGeo(new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), 14));
    geometry.rotateX(Math.PI / 2);
    const object = castRec(new THREE.Mesh(geometry, material));
    penGroup.add(object);
  };
  penAxis([[0, -.074], [.003, -.073], [.005, -.069], [.006, -.057], [.0059, .02], [.0052, .043], [.0047, .049]], mPenLacquer);
  penAxis([[.0048, .048], [.0048, .052], [.00465, .054]], mBrass);
  penAxis([[.00465, .054], [.00365, .063], [.00355, .07], [.00385, .075]], mPenGrip);
  const nib = trackGeo(new THREE.BufferGeometry());
  const nibVertices: number[] = [];
  for (const [z, width, height] of [[.073, .0033, .0031], [.080, .004, .0032], [.087, .0027, .00275], [.095, .00042, .0011]]) {
    nibVertices.push(-width, height - .0014, z, 0, height, z, width, height - .0014, z);
  }
  nib.setAttribute('position', new THREE.Float32BufferAttribute(nibVertices, 3));
  nib.setIndex([0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7, 8, 6, 9, 7, 7, 9, 10, 7, 10, 8, 8, 10, 11]);
  nib.computeVertexNormals();
  penGroup.add(castRec(new THREE.Mesh(nib, mBrass)));
  const slit = trackGeo(new THREE.BufferGeometry());
  slit.setAttribute('position', new THREE.Float32BufferAttribute([
    -.00015, .00325, .081, .00015, .00325, .081, -.00010, .00118, .095, .00010, .00118, .095,
  ], 3));
  slit.setIndex([0, 2, 1, 1, 2, 3]);
  penGroup.add(new THREE.Mesh(slit, mPenSlit));
  const penContact = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(.021, .19)), mContactShadow);
  penContact.rotation.x = -Math.PI / 2;
  penContact.position.y = -.0056;
  penGroup.add(penContact);
  group.add(penGroup);

  // --- STATE UPDATE FUNCTIONS ---
  let currentOpen = 0;

  function setOpenProgress(raw: number) {
    const p = THREE.MathUtils.clamp(raw, 0, 1);
    currentOpen = p;
    // Smooth cubic ease for heavy cloth cover
    const eased = p * p * (3 - 2 * p);

    // Front cover swings from 0 (closed on top of right block) to PI (open flat on desk to the left).
    // Pivot is at y = BOARD_H + BLOCK_H * 0.5 and frontBoard is at local y = BLOCK_H * 0.5 + BOARD_H * 0.5,
    // so at rotZ = PI its world y = BOARD_H * 0.5 — resting 100% flush on the oak tabletop symmetrically with backBoard!
    frontCoverPivot.rotation.z = eased * Math.PI;
    rightPageSurface.visible = p > .075;
    rightPageSurface.scale.y = THREE.MathUtils.smoothstep(p, .075, .38);
    // Left page block appears cleanly once cover passes ~42% open and settles smoothly
    const leftReveal = THREE.MathUtils.clamp((eased - 0.36) / 0.52, 0, 1);
    leftPagesGroup.visible = leftReveal > 0.01;
    leftPagesGroup.scale.set(Math.max(0.01, leftReveal), Math.max(0.05, leftReveal), 1);

    // Center the closed book at x = -BOARD_W * 0.5 so when closed it sits right in the middle of the space,
    // and slides smoothly to x = 0 as it opens into the full two-page spread!
    bookBody.position.x = THREE.MathUtils.lerp(-BOARD_W * 0.45, 0, eased);

    // Contact shadow widens naturally as cover opens
    contactShadow.scale.set(THREE.MathUtils.lerp(0.56, 1.0, eased), 1, 1);
    contactShadow.position.x = THREE.MathUtils.lerp(BOARD_W * 0.5, 0, eased);

    // Hide turning page if book is closing
    if (p < 0.92) {
      turningPage.mesh.visible = false;
      turnShadowMesh.visible = false;
    }
  }

  const setPageTurn: NotebookTurnFrame = (progress, direction, ink, grip) => {
    if (progress === 0) {
      mTurningPage.map = turnPageTex;
      mPageBack.map = turnPageTex;
      mRightPage.map = rightPageTex;
      mLeftPage.map = leftPageTex;
    }
    if (ink) {
      const makePageTexture = () => {
        const canvas = Object.assign(document.createElement('canvas'), { width: 384, height: 512 });
        const map = trackTex(new THREE.CanvasTexture(canvas));
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 4;
        return map;
      };
      printedTurn ??= { front: makePageTexture(), reverse: makePageTexture(), underneath: makePageTexture() };
      for (const face of ['front', 'reverse', 'underneath'] as const) {
        const map = printedTurn[face];
        const context = (map.image as HTMLCanvasElement).getContext('2d')!;
        context.drawImage(face === 'reverse' ? leftPageTex.image : rightPageTex.image, 0, 0);
        context.drawImage(ink[face], 0, 0);
        map.needsUpdate = true;
      }
      printedContents ??= trackTex(printedTurn.reverse.clone());
      printedContents.needsUpdate = true;
      printedTurn.reverse.repeat.x = -1;
      printedTurn.reverse.offset.x = 1;
      mTurningPage.map = printedTurn.front;
      mPageBack.map = printedTurn.reverse;
      mRightPage.map = printedTurn.underneath;
      mLeftPage.map = printedContents;
    }
    if (currentOpen < 0.92 || progress <= 0.002 || progress >= 0.998) {
      turningPage.mesh.visible = false;
      turnShadowMesh.visible = false;
      return;
    }
    turningPage.deform(progress, direction, grip);
    // Moving cast shadow sweeps smoothly across the facing page underneath
    const eased = progress * progress * (3 - 2 * progress);
    const sweep = direction === 1 ? 1 - eased * 2 : eased * 2 - 1; // +1 right -> -1 left
    turnShadowMesh.visible = true;
    const lift = Math.sin(progress * Math.PI);
    turnShadowMesh.position.x = sweep * NB_PAGE_W * .56;
    turnShadowMesh.scale.x = 1 - lift * .3;
    mTurnShadow.opacity = lift * .59;
  };

  // World-space corners of the OPEN two-page spread (relative to `group` so focusNotebook
  // always targets the exact center of the open book even when called while closed!)
  const localCorners = [
    new THREE.Vector3(-NB_PAGE_W, PAGE_SURFACE_Y + 0.006, -NB_PAGE_D * 0.5),
    new THREE.Vector3(NB_PAGE_W, PAGE_SURFACE_Y + 0.006, -NB_PAGE_D * 0.5),
    new THREE.Vector3(NB_PAGE_W, PAGE_SURFACE_Y + 0.006, NB_PAGE_D * 0.5),
    new THREE.Vector3(-NB_PAGE_W, PAGE_SURFACE_Y + 0.006, NB_PAGE_D * 0.5),
  ];

  // Project the text inside the right sheet, clear of the curved gutter and deckled edges.
  const readingCorners = [
    new THREE.Vector3(.005, PAGE_SURFACE_Y + .002, -NB_PAGE_D / 2 + .003),
    new THREE.Vector3(NB_PAGE_W - .002, PAGE_SURFACE_Y + .002, -NB_PAGE_D / 2 + .003),
    new THREE.Vector3(NB_PAGE_W - .002, PAGE_SURFACE_Y + .002, NB_PAGE_D / 2 - .003),
    new THREE.Vector3(.005, PAGE_SURFACE_Y + .002, NB_PAGE_D / 2 - .003),
  ];

  function getReadingPageWorldCorners(out: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]) {
    bookBody.updateWorldMatrix(true, false);
    for (let i = 0; i < 4; i++) out[i].copy(readingCorners[i]).applyMatrix4(bookBody.matrixWorld);
  }

  function getSpreadWorldCorners(out: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]) {
    group.updateWorldMatrix(true, false);
    for (let i = 0; i < 4; i++) {
      out[i].copy(localCorners[i]).applyMatrix4(group.matrixWorld);
    }
  }

  function getSpreadWorldCenter(out: THREE.Vector3): THREE.Vector3 {
    group.updateWorldMatrix(true, false);
    return out.set(0, PAGE_SURFACE_Y + 0.006, 0).applyMatrix4(group.matrixWorld);
  }

  function getSpreadBasis() {
    group.updateWorldMatrix(true, false);
    const m = group.matrixWorld;
    const right = new THREE.Vector3(1, 0, 0).transformDirection(m).normalize();
    const up = new THREE.Vector3(0, 1, 0).transformDirection(m).normalize();
    const forward = new THREE.Vector3(0, 0, 1).transformDirection(m).normalize();
    return { right, forward, up };
  }

  // Start closed on the desk!
  setOpenProgress(0);

  function dispose() {
    ribbon.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return {
    group,
    setOpenProgress,
    setPageTurn,
    getRibbonWorldPoint: ribbon.worldPoint,
    pulseRibbon: ribbon.pulse,
    updateRibbon: ribbon.update,
    getReadingPageWorldCorners,
    getSpreadWorldCorners,
    getSpreadWorldCenter,
    getSpreadBasis,
    dispose,
  };
}
