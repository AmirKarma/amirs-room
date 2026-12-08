import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TIME_PHASES, type TimePhase } from '../lib/frankfurtTime';
import {
  CHAMFER_Z,
  CHIMNEY_W,
  CHIMNEY_Z,
  DUCT_X,
  DUCT_Z,
  ROOM_D,
  ROOM_H,
  ROOM_W,
  type RoomViewMode,
} from '../lib/iso';
import {
  createDiaryPagesTexture,
  createKnitTexture,
  createOakFloorTexture,
  createPhotoPaintingTexture,
  createPlasterTexture,
  createRugTexture,
  createWoodTexture,
} from '../lib/textures3d';
import { renderTvCartoonFrame, type TvChannel } from '../lib/tvCartoonCanvas';
import type { HotspotId, LiliSpot } from './illustrations/SanctuaryView';
import type { LiliAction } from './illustrations/LiliCat';

interface Room3DStageProps {
  viewMode: RoomViewMode;
  timePhase: TimePhase;
  isDecember: boolean;
  isPlayingMusic: boolean;
  tvChannel: TvChannel;
  zoomTarget: HotspotId | null;
  liliSpot: LiliSpot;
  liliAction: LiliAction;
  spideySwinging: boolean;
  onSelectObject: (id: HotspotId) => void;
}

const CX = ROOM_W / 2; // 2.825
const CZ = ROOM_D / 2; // 3.10

const LABELS: Record<HotspotId, { title: string; sub: string }> = {
  window: { title: 'Frankfurt Window', sub: 'Click to shift sky & time' },
  diary: { title: 'My Thoughts', sub: 'Diary · فارسی / DE / EN' },
  photos: { title: 'My Memories', sub: 'Photo Wall · 6 pinned prints' },
  turntable: { title: 'My Soundtrack', sub: 'Analog turntable & liner notes' },
  tv: { title: 'My Cinema', sub: 'Favorite films & VHS shelf' },
  telescope: { title: 'My Curiosity', sub: 'Telescope · Look at the sky' },
  lili: { title: 'Lili', sub: 'Roommate · Pet, feed or play' },
  spiderman: { title: '???', sub: 'Wait… who is on the TV shelf?' },
  door: { title: 'Room Door', sub: 'Guestbook & About Amir' },
};

// Snug wide framing of the spacious 5.65m x 6.20m Altbau room
const VIEW_CAMERAS: Record<RoomViewMode, { pos: [number, number, number]; target: [number, number, number] }> = {
  sanctuary: { pos: [6.05, 4.95, 6.15], target: [-0.08, 1.05, -0.25] },
  cinema: { pos: [5.85, 4.75, -5.85], target: [-0.05, 1.05, 0.5] },
};

const OBJECT_CAMERAS: Partial<Record<HotspotId, { pos: [number, number, number]; target: [number, number, number] }>> = {
  diary: { pos: [-0.6, 1.9, -0.9], target: [-0.75, 0.85, -2.6] },
  photos: { pos: [0.55, 1.95, -0.8], target: [-2.02, 1.82, -1.05] },
  telescope: { pos: [0.35, 1.75, 0.45], target: [0.34, 1.05, -1.94] },
  turntable: { pos: [-0.45, 1.75, 0.85], target: [-0.56, 0.75, 2.76] },
  tv: { pos: [0.55, 1.65, 0.65], target: [0.44, 1.16, 2.9] },
  door: { pos: [-0.55, 1.85, 1.25], target: [-2.78, 1.25, 2.55] },
};

function rx(x: number) {
  return x - CX;
}
function rz(z: number) {
  return z - CZ;
}

export const Room3DStage: React.FC<Room3DStageProps> = ({
  viewMode,
  timePhase,
  isDecember,
  isPlayingMusic,
  tvChannel,
  zoomTarget,
  liliSpot,
  liliAction,
  spideySwinging,
  onSelectObject,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{ id: HotspotId; x: number; y: number } | null>(null);

  const stateRef = useRef({
    viewMode,
    timePhase,
    isDecember,
    isPlayingMusic,
    tvChannel,
    zoomTarget,
    liliSpot,
    liliAction,
    spideySwinging,
  });
  stateRef.current = {
    viewMode,
    timePhase,
    isDecember,
    isPlayingMusic,
    tvChannel,
    zoomTarget,
    liliSpot,
    liliAction,
    spideySwinging,
  };

  const onSelectRef = useRef(onSelectObject);
  onSelectRef.current = onSelectObject;

  const camGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(...VIEW_CAMERAS[viewMode].pos),
    target: new THREE.Vector3(...VIEW_CAMERAS[viewMode].target),
    active: true,
  });

  useEffect(() => {
    const preset = (zoomTarget && OBJECT_CAMERAS[zoomTarget]) || VIEW_CAMERAS[viewMode];
    camGoalRef.current = {
      pos: new THREE.Vector3(...preset.pos),
      target: new THREE.Vector3(...preset.target),
      active: true,
    };
  }, [viewMode, zoomTarget]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 80);
    camera.position.set(...VIEW_CAMERAS[stateRef.current.viewMode].pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 4.8;
    controls.maxDistance = 13.8;
    controls.minPolarAngle = 0.48;
    controls.maxPolarAngle = Math.PI / 2 - 0.12;
    controls.target.set(...VIEW_CAMERAS[stateRef.current.viewMode].target);

    const stopGlide = () => {
      camGoalRef.current.active = false;
    };
    controls.addEventListener('start', stopGlide);

    // ================= TEXTURES & COZY MATTE MATERIALS =================
    const oakFloorTex = createOakFloorTexture();
    const plasterTex = createPlasterTexture('#E6DCC9');
    const oakTex = createWoodTexture('#C29362', '#8C6038');
    const walnutTex = createWoodTexture('#6E4932', '#472D1D');
    const rugTex = createRugTexture();
    const rustKnitTex = createKnitTexture('#9E523D', '#703322');
    const ochreKnitTex = createKnitTexture('#C89043', '#966728');
    const diaryTex = createDiaryPagesTexture();

    // Live Animated Cartoon CanvasTexture for the 3D TV Screen!
    const tvCanvas = document.createElement('canvas');
    tvCanvas.width = 320;
    tvCanvas.height = 184;
    const tvCtx = tvCanvas.getContext('2d')!;
    renderTvCartoonFrame(tvCtx, 320, 184, stateRef.current.tvChannel, 0);
    const tvTex = new THREE.CanvasTexture(tvCanvas);
    tvTex.colorSpace = THREE.SRGBColorSpace;

    const mPlaster = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.94, metalness: 0.0 });
    const mTrim = new THREE.MeshStandardMaterial({ color: '#F5EFE3', roughness: 0.82 });
    const mOakFloor = new THREE.MeshStandardMaterial({ map: oakFloorTex, roughness: 0.62, metalness: 0.02 });
    const mOak = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.65 });
    const mWalnut = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.56 });
    const mLinen = new THREE.MeshStandardMaterial({ color: '#F2EADE', roughness: 0.96 });
    const mDuvet = new THREE.MeshStandardMaterial({ color: '#E8DCC8', roughness: 0.95 });
    const mRust = new THREE.MeshStandardMaterial({ map: rustKnitTex, roughness: 0.96 });
    const mOchre = new THREE.MeshStandardMaterial({ map: ochreKnitTex, roughness: 0.95 });
    const mVelvet = new THREE.MeshStandardMaterial({ color: '#374F3F', roughness: 0.9 });
    const mTerracotta = new THREE.MeshStandardMaterial({ color: '#AF6044', roughness: 0.88 });
    const mBrass = new THREE.MeshStandardMaterial({ color: '#C89B50', roughness: 0.34, metalness: 0.68 });
    const mCharcoal = new THREE.MeshStandardMaterial({ color: '#262321', roughness: 0.52 });
    const mFoliage = new THREE.MeshStandardMaterial({ color: '#5D8353', roughness: 0.82 });
    const mLampShade = new THREE.MeshStandardMaterial({
      color: '#FAF0DA',
      emissive: '#F2B868',
      emissiveIntensity: 0.45,
      roughness: 0.85,
    });
    const mLantern = new THREE.MeshStandardMaterial({
      color: '#FCF3DF',
      emissive: '#F5BA6B',
      emissiveIntensity: 0.55,
      roughness: 0.88,
    });

    const interactiveMeshes: THREE.Object3D[] = [];
    const tagHotspot = (obj: THREE.Object3D, id: HotspotId) => {
      obj.userData.hotspot = id;
      obj.traverse((child) => {
        child.userData.hotspot = id;
        if ((child as THREE.Mesh).isMesh) {
          interactiveMeshes.push(child);
        }
      });
    };

    const castRec = (mesh: THREE.Mesh, cast = true, receive = true) => {
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      return mesh;
    };

    const roomRoot = new THREE.Group();
    scene.add(roomRoot);

    const wallFarGroup = new THREE.Group();
    const wallLeftGroup = new THREE.Group();
    const wallRightGroup = new THREE.Group();
    const wallNearGroup = new THREE.Group();
    roomRoot.add(wallFarGroup, wallLeftGroup, wallRightGroup, wallNearGroup);

    const W = ROOM_W;
    const D = ROOM_D;
    const H = ROOM_H;
    const CW = CHIMNEY_W;
    const CZ_END = CHIMNEY_Z;
    const CHZ = CHAMFER_Z;

    // ================= 1. WIDE FLOOR SLAB & HONEY-OAK PLANKS =================
    const floorShape = new THREE.Shape();
    floorShape.moveTo(rx(CW), -rz(0));
    floorShape.lineTo(rx(W), -rz(0));
    floorShape.lineTo(rx(W), -rz(DUCT_Z));
    floorShape.lineTo(rx(DUCT_X), -rz(DUCT_Z));
    floorShape.lineTo(rx(DUCT_X), -rz(D));
    floorShape.lineTo(rx(0), -rz(D));
    floorShape.lineTo(rx(0), -rz(CHZ));
    floorShape.lineTo(rx(CW), -rz(CZ_END));
    floorShape.closePath();

    const slabGeo = new THREE.ExtrudeGeometry(floorShape, {
      depth: 0.19,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    slabGeo.rotateX(-Math.PI / 2);
    const slabMesh = castRec(new THREE.Mesh(slabGeo, mOak), false, true);
    slabMesh.position.y = -0.2;
    roomRoot.add(slabMesh);

    const floorTopGeo = new THREE.ShapeGeometry(floorShape);
    floorTopGeo.rotateX(-Math.PI / 2);
    const uvAttr = floorTopGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, (uvAttr.getX(i) + 3.0) / 4.2, (uvAttr.getY(i) + 3.2) / 5.4);
    }
    const floorTop = castRec(new THREE.Mesh(floorTopGeo, mOakFloor), false, true);
    floorTop.position.y = 0.005;
    roomRoot.add(floorTop);

    // ================= 2. FAR WALL (Z = 0) + GRAND WIDE FRANKFURT WINDOW =================
    const wallThick = 0.14;
    const addWallPart = (
      group: THREE.Group,
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
      mat = mPlaster
    ) => {
      const geo = new RoundedBoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 2, 0.015);
      const mesh = castRec(new THREE.Mesh(geo, mat), true, true);
      mesh.position.set(rx((x0 + x1) / 2), (y0 + y1) / 2, rz((z0 + z1) / 2));
      group.add(mesh);
      return mesh;
    };

    // Grand Wide Window cutout: x 2.02..3.94, y 0.95..2.66
    addWallPart(wallFarGroup, CW, 0, -wallThick, W, 0.95, 0);
    addWallPart(wallFarGroup, CW, 2.66, -wallThick, W, H, 0);
    addWallPart(wallFarGroup, CW, 0.95, -wallThick, 2.02, 2.66, 0);
    addWallPart(wallFarGroup, 3.94, 0.95, -wallThick, W, 2.66, 0);
    addWallPart(wallFarGroup, CW, H - 0.1, 0, W, H, 0.06, mTrim);
    addWallPart(wallFarGroup, CW, 0, 0, W, 0.14, 0.03, mTrim);

    const windowGroup = new THREE.Group();
    wallFarGroup.add(windowGroup);

    addWallPart(windowGroup, 2.02, 0.95, -0.1, 2.08, 2.66, -0.02, mTrim);
    addWallPart(windowGroup, 3.88, 0.95, -0.1, 3.94, 2.66, -0.02, mTrim);
    addWallPart(windowGroup, 2.02, 2.6, -0.1, 3.94, 2.66, -0.02, mTrim);
    addWallPart(windowGroup, 2.02, 0.95, -0.1, 3.94, 1.01, -0.02, mTrim);
    addWallPart(windowGroup, 2.95, 0.95, -0.09, 3.01, 2.66, -0.03, mTrim);
    addWallPart(windowGroup, 2.02, 2.18, -0.09, 3.94, 2.24, -0.03, mTrim);
    addWallPart(windowGroup, 1.9, 0.91, -0.22, 4.06, 0.97, 0.16, mOak);

    const skyMat = new THREE.MeshBasicMaterial({ color: '#A8C4DC' });
    const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.72), skyMat);
    skyPlane.position.set(rx(2.98), 1.8, rz(-0.24));
    windowGroup.add(skyPlane);

    const facadeMat = new THREE.MeshBasicMaterial({ color: '#CFC2B0' });
    const oppFacade = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.1), facadeMat);
    oppFacade.position.set(rx(2.98), 1.49, rz(-0.22));
    windowGroup.add(oppFacade);

    const oppWinMats: THREE.MeshBasicMaterial[] = [];
    [
      [2.3, 1.9], [2.98, 1.9], [3.62, 1.9],
      [2.3, 1.4], [2.98, 1.4], [3.62, 1.4],
    ].forEach(([wx, wy]) => {
      const wm = new THREE.MeshBasicMaterial({ color: '#F2BE6D' });
      oppWinMats.push(wm);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), wm);
      pane.position.set(rx(wx), wy, rz(-0.205));
      windowGroup.add(pane);
    });

    addWallPart(windowGroup, 2.2, 0.97, -0.1, 2.48, 1.02, 0.08, mVelvet);
    addWallPart(windowGroup, 2.24, 1.02, -0.08, 2.44, 1.06, 0.06, mRust);
    const vase = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.058, 0.17, 14), mTerracotta));
    vase.position.set(rx(2.7), 1.05, rz(-0.02));
    windowGroup.add(vase);

    const candleFlames: THREE.Mesh[] = [];
    const mFlame = new THREE.MeshBasicMaterial({ color: '#FFD472' });
    [
      [3.4, 0.14, -0.04],
      [3.54, 0.1, 0.02],
      [3.68, 0.17, -0.03],
    ].forEach(([cx, ch, cz]) => {
      const wax = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, ch, 12), mLinen));
      wax.position.set(rx(cx), 0.97 + ch / 2, rz(cz));
      windowGroup.add(wax);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.048, 8), mFlame);
      fl.position.set(rx(cx), 0.97 + ch + 0.028, rz(cz));
      windowGroup.add(fl);
      candleFlames.push(fl);
    });

    const decemberGroup = new THREE.Group();
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.145 : 0.062;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const adventsStar = new THREE.Mesh(
      new THREE.ExtrudeGeometry(starShape, { depth: 0.02, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color: '#FDE8B4', emissive: '#F5BD65', emissiveIntensity: 0.78, roughness: 0.6 })
    );
    adventsStar.position.set(rx(3.44), 2.38, rz(-0.04));
    decemberGroup.add(adventsStar);

    const snowGeo = new THREE.BufferGeometry();
    const snowCount = 46;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = rx(2.06 + Math.random() * 1.84);
      snowPositions[i * 3 + 1] = 1.0 + Math.random() * 1.6;
      snowPositions[i * 3 + 2] = rz(-0.18 + Math.random() * 0.1);
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowPoints = new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: '#FFFFFF', size: 0.048, transparent: true, opacity: 0.85 })
    );
    decemberGroup.add(snowPoints);
    windowGroup.add(decemberGroup);
    tagHotspot(windowGroup, 'window');

    // ================= 3. LEFT CHIMNEY WALL: PHOTO WALL + 3 BOOK SHELVES + DOOR =================
    addWallPart(wallLeftGroup, CW - wallThick, 0, -wallThick, CW, H, CZ_END);
    addWallPart(wallLeftGroup, CW, H - 0.1, 0, CW + 0.06, H, CZ_END, mTrim);
    addWallPart(wallLeftGroup, CW, 0, 0, CW + 0.03, 0.14, CZ_END, mTrim);

    const chamferDx = CW;
    const chamferDz = CHZ - CZ_END;
    const chamferLen = Math.hypot(chamferDx, chamferDz);
    const chamferAngle = Math.atan2(chamferDx, chamferDz);
    const chamferWall = castRec(new THREE.Mesh(new RoundedBoxGeometry(wallThick, H, chamferLen, 2, 0.015), mPlaster));
    chamferWall.position.set(rx(CW / 2), H / 2, rz((CZ_END + CHZ) / 2));
    chamferWall.rotation.y = -chamferAngle;
    wallLeftGroup.add(chamferWall);

    const mirrorFrame = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.04, 1.34, 0.52, 2, 0.01), mWalnut));
    mirrorFrame.position.set(rx(CW / 2 + 0.05), 1.44, rz((CZ_END + CHZ) / 2 + 0.04));
    mirrorFrame.rotation.y = -chamferAngle;
    wallLeftGroup.add(mirrorFrame);
    const mirrorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 1.24),
      new THREE.MeshStandardMaterial({ color: '#C8D6DF', roughness: 0.15, metalness: 0.65 })
    );
    mirrorGlass.position.set(rx(CW / 2 + 0.075), 1.44, rz((CZ_END + CHZ) / 2 + 0.06));
    mirrorGlass.rotation.y = Math.PI / 2 - chamferAngle;
    wallLeftGroup.add(mirrorGlass);

    addWallPart(wallLeftGroup, -wallThick, 0, CHZ, 0, H, 5.18);
    addWallPart(wallLeftGroup, -wallThick, 2.4, 5.18, 0, H, D);
    const doorGroup = new THREE.Group();
    wallLeftGroup.add(doorGroup);
    addWallPart(doorGroup, -0.03, 0, 5.14, 0.05, 2.42, 6.12, mTrim);
    addWallPart(doorGroup, 0.01, 0.02, 5.22, 0.06, 2.32, 6.04, new THREE.MeshStandardMaterial({ color: '#E8DFCE', roughness: 0.8 }));
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), mBrass);
    handle.position.set(rx(0.08), 1.12, rz(5.32));
    doorGroup.add(handle);
    tagHotspot(doorGroup, 'door');

    // Photo Wall on Chimney Breast
    const photoWallGroup = new THREE.Group();
    wallLeftGroup.add(photoWallGroup);
    const frameSpecs = [
      { z: 1.22, y: 1.88, w: 0.5, h: 0.62, mat: mWalnut },
      { z: 1.78, y: 2.16, w: 0.36, h: 0.44, mat: mTrim },
      { z: 1.8, y: 1.66, w: 0.44, h: 0.34, mat: mOak },
      { z: 1.24, y: 1.32, w: 0.32, h: 0.38, mat: mTrim },
      { z: 2.5, y: 1.92, w: 0.58, h: 0.46, mat: mCharcoal },
      { z: 2.5, y: 2.44, w: 0.4, h: 0.48, mat: mOak },
    ];
    frameSpecs.forEach((f, idx) => {
      const fr = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.038, f.h, f.w, 2, 0.008), f.mat));
      fr.position.set(rx(CW + 0.02), f.y, rz(f.z));
      photoWallGroup.add(fr);
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(f.w - 0.06, f.h - 0.06),
        new THREE.MeshStandardMaterial({ map: createPhotoPaintingTexture(idx), roughness: 0.85 })
      );
      art.position.set(rx(CW + 0.042), f.y, rz(f.z));
      art.rotation.y = Math.PI / 2;
      photoWallGroup.add(art);
    });
    tagHotspot(photoWallGroup, 'photos');

    const bookMats = [
      new THREE.MeshStandardMaterial({ color: '#9A4E3B', roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: '#3E5747', roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: '#C89042', roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: '#3F5572', roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: '#B86E52', roughness: 0.82 }),
    ];
    [0.94, 1.38, 1.82].forEach((sy, sIdx) => {
      addWallPart(wallLeftGroup, CW, sy, 3.12, CW + 0.28, sy + 0.04, 3.88, mOak);
      for (let b = 0; b < 7; b++) {
        const bh = 0.19 + ((b + sIdx) % 3) * 0.04;
        const bk = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.19, bh, 0.072, 2, 0.008), bookMats[(b + sIdx) % bookMats.length]));
        bk.position.set(rx(CW + 0.13), sy + 0.04 + bh / 2, rz(3.2 + b * 0.098));
        wallLeftGroup.add(bk);
      }
    });
    const sconceShade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.15, 16), mLampShade);
    sconceShade.position.set(rx(CW + 0.2), 2.52, rz(3.5));
    wallLeftGroup.add(sconceShade);

    // ================= 4. RIGHT WALL (X = 5.65) + BUILT-IN WARDROBE =================
    addWallPart(wallRightGroup, W, 0, -wallThick, W + wallThick, H, DUCT_Z);
    addWallPart(wallRightGroup, W - 0.06, H - 0.1, 0, W, H, DUCT_Z, mTrim);
    addWallPart(wallRightGroup, DUCT_X, 0, DUCT_Z, W + wallThick, H, D + wallThick);

    const wardrobeBody = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.64, 3.06, 2.72, 3, 0.025), mPlaster));
    wardrobeBody.position.set(rx(5.32), 1.54, rz(4.3));
    wallRightGroup.add(wardrobeBody);
    addWallPart(wallRightGroup, 4.98, 2.4, 2.96, 5.01, 2.44, 5.64, mTrim);
    const wPull1 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 10), mBrass);
    wPull1.position.set(rx(4.98), 1.38, rz(4.22));
    const wPull2 = wPull1.clone();
    wPull2.position.z = rz(4.38);
    wallRightGroup.add(wPull1, wPull2);

    // ================= 5. WIDE NEAR WALL (Z = 6.20): TV CONSOLE, TURNTABLE, SPIDEY, BOOKCASE =================
    addWallPart(wallNearGroup, -wallThick, 0, D, DUCT_X, H, D + wallThick);
    addWallPart(wallNearGroup, 0, H - 0.1, D - 0.06, DUCT_X, H, D, mTrim);
    addWallPart(wallNearGroup, 0, 0, D - 0.03, DUCT_X, 0.14, D, mTrim);

    // Wide Walnut & Oak TV Console (x 1.90..4.35 = 2.45m!)
    addWallPart(wallNearGroup, 1.9, 0.15, 5.7, 4.35, 0.58, 6.14, mOak);
    addWallPart(wallNearGroup, 1.88, 0.58, 5.68, 4.37, 0.63, 6.16, mWalnut);
    [
      [2.0, 5.76], [4.24, 5.76], [2.0, 6.08], [4.24, 6.08],
    ].forEach(([lx, lz]) => {
      const leg = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.16, 10), mWalnut));
      leg.position.set(rx(lx), 0.08, rz(lz));
      wallNearGroup.add(leg);
    });
    [2.52, 3.74].forEach((kx) => {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), mBrass);
      knob.position.set(rx(kx), 0.37, rz(5.68));
      wallNearGroup.add(knob);
    });

    // Dedicated roomy Analog Turntable + Spinning Vinyl + Leaning Sleeves
    const turntableGroup = new THREE.Group();
    wallNearGroup.add(turntableGroup);
    const ttPlinth = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.085, 0.38, 3, 0.015), mCharcoal));
    ttPlinth.position.set(rx(2.26), 0.67, rz(5.88));
    turntableGroup.add(ttPlinth);

    const vinylGroup = new THREE.Group();
    vinylGroup.position.set(rx(2.23), 0.725, rz(5.88));
    const vinylDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.012, 28), new THREE.MeshStandardMaterial({ color: '#171514', roughness: 0.32 }));
    const vinylLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.014, 18), mTerracotta);
    const vinylGrooveMark = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.016, 0.008), new THREE.MeshStandardMaterial({ color: '#3E3833' }));
    vinylGrooveMark.position.x = 0.07;
    vinylGroup.add(vinylDisc, vinylLabel, vinylGrooveMark);
    turntableGroup.add(vinylGroup);

    const tonearmPivot = new THREE.Group();
    tonearmPivot.position.set(rx(2.43), 0.735, rz(5.98));
    const tonearmStick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.21, 8), mBrass);
    tonearmStick.rotation.x = Math.PI / 2;
    tonearmStick.position.z = -0.1;
    tonearmPivot.add(tonearmStick);
    turntableGroup.add(tonearmPivot);

    [
      [4.0, '#9B4F3B'],
      [4.1, '#3B5242'],
      [4.2, '#3B4F6B'],
    ].forEach(([vx, col]) => {
      const sleeve = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.33, 0.33, 2, 0.005), new THREE.MeshStandardMaterial({ color: col as string, roughness: 0.85 })));
      sleeve.position.set(rx(vx as number), 0.8, rz(5.92));
      sleeve.rotation.z = -0.14;
      turntableGroup.add(sleeve);
    });
    tagHotspot(turntableGroup, 'turntable');

    // Interactive Cozy TV
    const tvGroup = new THREE.Group();
    wallNearGroup.add(tvGroup);
    const tvPanel = castRec(new THREE.Mesh(new RoundedBoxGeometry(1.44, 0.85, 0.06, 3, 0.02), mCharcoal));
    tvPanel.position.set(rx(3.26), 1.16, rz(6.04));
    tvGroup.add(tvPanel);
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.76),
      new THREE.MeshStandardMaterial({
        map: tvTex,
        emissive: '#FFFFFF',
        emissiveMap: tvTex,
        emissiveIntensity: 0.78,
        roughness: 0.28,
      })
    );
    tvScreen.position.set(rx(3.26), 1.16, rz(6.006));
    tvScreen.rotation.y = Math.PI;
    tvGroup.add(tvScreen);
    const tvNeck = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.18, 0.08, 2, 0.01), mCharcoal));
    tvNeck.position.set(rx(3.26), 0.71, rz(6.04));
    tvGroup.add(tvNeck);
    tagHotspot(tvGroup, 'tv');

    // Wide Floating Shelf above TV + Books + Pothos + Spider-Man
    addWallPart(wallNearGroup, 2.08, 2.04, 5.94, 4.2, 2.09, 6.18, mOak);
    for (let b = 0; b < 9; b++) {
      const bh = 0.21 + (b % 3) * 0.04;
      const bk = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.075, bh, 0.17, 2, 0.008), bookMats[b % bookMats.length]));
      bk.position.set(rx(4.04 - b * 0.098), 2.09 + bh / 2, rz(6.06));
      wallNearGroup.add(bk);
    }
    const shelfPot = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.13, 12), mTerracotta));
    shelfPot.position.set(rx(2.24), 2.15, rz(6.04));
    wallNearGroup.add(shelfPot);
    [0, 1, 2, 3].forEach((v) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), mFoliage);
      leaf.position.set(rx(2.2 + (v % 2) * 0.09), 2.08 - v * 0.088, rz(5.98));
      wallNearGroup.add(leaf);
    });

    const spideyGroup = new THREE.Group();
    spideyGroup.position.set(rx(2.64), 2.1, rz(6.04));
    const mSpideyRed = new THREE.MeshStandardMaterial({ color: '#C93632', roughness: 0.55 });
    const mSpideyBlue = new THREE.MeshStandardMaterial({ color: '#28456E', roughness: 0.62 });
    const spLegs = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.145, 0.088, 0.115, 2, 0.025), mSpideyBlue));
    spLegs.position.y = 0.044;
    const spTorso = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.12, 0.098, 2, 0.025), mSpideyRed));
    spTorso.position.y = 0.13;
    const spHead = castRec(new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 14), mSpideyRed));
    spHead.position.y = 0.24;
    const mEyeWhite = new THREE.MeshBasicMaterial({ color: '#FFFDF8' });
    const spEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), mEyeWhite);
    spEyeL.scale.set(1.2, 0.85, 0.5);
    spEyeL.position.set(-0.032, 0.25, -0.07);
    const spEyeR = spEyeL.clone();
    spEyeR.position.x = 0.032;
    spideyGroup.add(spLegs, spTorso, spHead, spEyeL, spEyeR);
    wallNearGroup.add(spideyGroup);
    tagHotspot(spideyGroup, 'spiderman');

    // Tall Oak Bookcase (x 0.52..1.40, z 5.82..6.18) with generous gap before TV console!
    addWallPart(wallNearGroup, 0.52, 0.01, 5.82, 0.56, 2.12, 6.18, mOak);
    addWallPart(wallNearGroup, 1.36, 0.01, 5.82, 1.4, 2.12, 6.18, mOak);
    addWallPart(wallNearGroup, 0.52, 0.01, 6.14, 1.4, 2.12, 6.18, mWalnut);
    [0.06, 0.48, 0.9, 1.32, 1.74, 2.09].forEach((sy, row) => {
      addWallPart(wallNearGroup, 0.54, sy, 5.83, 1.38, sy + 0.03, 6.16, mOak);
      if (row < 5) {
        for (let b = 0; b < 8; b++) {
          const bh = 0.21 + ((b * 3 + row) % 3) * 0.045;
          const bk = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.08, bh, 0.22, 2, 0.008), bookMats[(b + row * 2) % bookMats.length]));
          bk.position.set(rx(0.63 + b * 0.095), sy + 0.03 + bh / 2, rz(6.0));
          wallNearGroup.add(bk);
        }
      }
    });
    const globeLamp = new THREE.Mesh(new THREE.SphereGeometry(0.108, 16, 16), mLampShade);
    globeLamp.position.set(rx(1.2), 2.22, rz(5.98));
    wallNearGroup.add(globeLamp);

    // Wide-spaced Floor Lamp & Side Table (zero overlap with TV or Armchair!)
    const floorLampBase = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.032, 18), mWalnut));
    floorLampBase.position.set(rx(4.46), 0.02, rz(5.18));
    const floorLampStem = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 1.54, 10), mBrass));
    floorLampStem.position.set(rx(4.46), 0.79, rz(5.18));
    const floorLampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.3, 20, 1, false), mLampShade);
    floorLampShade.position.set(rx(4.46), 1.62, rz(5.18));
    roomRoot.add(floorLampBase, floorLampStem, floorLampShade);

    const sideTableTop = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.034, 20), mOak));
    sideTableTop.position.set(rx(3.62), 0.51, rz(5.04));
    const sideTableStem = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.065, 0.49, 12), mWalnut));
    sideTableStem.position.set(rx(3.62), 0.25, rz(5.04));
    roomRoot.add(sideTableTop, sideTableStem);

    // ================= 6. SPACIOUS OAK DESK + OPEN DIARY + DESK CHAIR =================
    const deskGroup = new THREE.Group();
    roomRoot.add(deskGroup);
    const deskSurface = castRec(new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.06, 0.68, 3, 0.018), mOak));
    deskSurface.position.set(rx(1.69), 0.75, rz(0.4));
    deskGroup.add(deskSurface);
    [
      [1.06, 0.12], [2.32, 0.12], [1.06, 0.68], [2.32, 0.68],
    ].forEach(([lx, lz]) => {
      const leg = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.74, 10), mOak));
      leg.position.set(rx(lx), 0.37, rz(lz));
      deskGroup.add(leg);
    });
    const monBody = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.37, 0.038, 2, 0.012), mCharcoal));
    monBody.position.set(rx(1.54), 1.1, rz(0.2));
    const monStand = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 10), mCharcoal));
    monStand.position.set(rx(1.54), 0.85, rz(0.2));
    const deskMug = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.095, 14), mLinen));
    deskMug.position.set(rx(1.94), 0.82, rz(0.3));
    deskGroup.add(monBody, monStand, deskMug);

    const diaryCover = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.025, 0.27, 2, 0.008), new THREE.MeshStandardMaterial({ color: '#31445B', roughness: 0.85 })));
    diaryCover.position.set(rx(2.06), 0.79, rz(0.52));
    diaryCover.rotation.y = -0.18;
    const diaryPages = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.027, 0.24, 2, 0.006), new THREE.MeshStandardMaterial({ map: diaryTex, roughness: 0.92 })));
    diaryPages.position.set(rx(2.06), 0.8, rz(0.52));
    diaryPages.rotation.y = -0.18;
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.11), mRust);
    ribbon.position.set(rx(2.09), 0.805, rz(0.66));
    deskGroup.add(diaryCover, diaryPages, ribbon);

    const tLampBase = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.026, 16), mBrass));
    tLampBase.position.set(rx(2.22), 0.79, rz(0.18));
    const tLampStem = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.4, 8), mBrass));
    tLampStem.position.set(rx(2.22), 0.99, rz(0.18));
    const tLampShade = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.15, 16), mLampShade);
    tLampShade.position.set(rx(2.18), 1.18, rz(0.24));
    tLampShade.rotation.x = 0.28;
    deskGroup.add(tLampBase, tLampStem, tLampShade);
    tagHotspot(deskGroup, 'diary');

    const dChair = new THREE.Group();
    dChair.position.set(rx(1.66), 0, rz(1.24));
    dChair.rotation.y = 0.22;
    const dcSeat = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.095, 0.46, 3, 0.04), mVelvet));
    dcSeat.position.y = 0.44;
    const dcBack = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.46, 0.095, 3, 0.04), mVelvet));
    dcBack.position.set(0, 0.73, 0.19);
    const dcThrow = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.25, 0.14, 3, 0.03), mOchre));
    dcThrow.position.set(0.06, 0.85, 0.19);
    [
      [-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17],
    ].forEach(([cx, cz]) => {
      const l = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.015, 0.44, 8), mWalnut));
      l.position.set(cx, 0.22, cz);
      dChair.add(l);
    });
    dChair.add(dcSeat, dcBack, dcThrow);
    roomRoot.add(dChair);

    // ================= 7. BRASS & IVORY TELESCOPE (OWN WIDE SUNLIT SPOTLIGHT) =================
    const telescopeGroup = new THREE.Group();
    telescopeGroup.position.set(rx(3.16), 0, rz(1.16));
    [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].forEach((ang) => {
      const leg = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 1.0, 8), mOak));
      leg.position.set(Math.cos(ang) * 0.15, 0.47, Math.sin(ang) * 0.15);
      leg.rotation.z = Math.cos(ang) * 0.28;
      leg.rotation.x = -Math.sin(ang) * 0.28;
      telescopeGroup.add(leg);
    });
    const teleTube = new THREE.Group();
    teleTube.position.set(0, 0.98, 0);
    teleTube.rotation.y = 0.24;
    teleTube.rotation.x = 0.5;
    const tubeBody = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.78, 18), mLinen));
    tubeBody.rotation.x = Math.PI / 2;
    const brassCap = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.066, 0.16, 18), mBrass));
    brassCap.rotation.x = Math.PI / 2;
    brassCap.position.z = -0.37;
    teleTube.add(tubeBody, brassCap);
    telescopeGroup.add(teleTube);
    roomRoot.add(telescopeGroup);
    tagHotspot(telescopeGroup, 'telescope');

    // ================= 8. PLUMP DOUBLE BED + BEDSIDE LEDGE (FAR RIGHT) =================
    const bedGroup = new THREE.Group();
    roomRoot.add(bedGroup);
    const bedFrame = castRec(new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.26, 2.24, 3, 0.04), mOak));
    bedFrame.position.set(rx(4.78), 0.16, rz(1.26));
    const headboard = castRec(new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.92, 0.1, 3, 0.03), mOak));
    headboard.position.set(rx(4.78), 0.55, rz(0.14));
    const mattress = castRec(new THREE.Mesh(new RoundedBoxGeometry(1.54, 0.24, 2.16, 4, 0.08), mLinen));
    mattress.position.set(rx(4.78), 0.38, rz(1.27));
    const duvet = castRec(new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.23, 1.48, 4, 0.11), mDuvet));
    duvet.position.set(rx(4.78), 0.54, rz(1.62));
    const blanket = castRec(new THREE.Mesh(new RoundedBoxGeometry(1.63, 0.17, 0.7, 4, 0.08), mRust));
    blanket.position.set(rx(4.78), 0.58, rz(1.94));
    const pilL = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.19, 0.45, 4, 0.09), mLinen));
    pilL.position.set(rx(4.38), 0.59, rz(0.48));
    pilL.rotation.x = 0.22;
    const pilR = pilL.clone();
    pilR.position.x = rx(5.16);
    const pilOchre = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.17, 0.35, 4, 0.08), mOchre));
    pilOchre.position.set(rx(4.86), 0.65, rz(0.7));
    pilOchre.rotation.x = 0.28;
    bedGroup.add(bedFrame, headboard, mattress, duvet, blanket, pilL, pilR, pilOchre);

    addWallPart(wallRightGroup, 5.22, 1.0, 0.4, W, 1.05, 0.96, mOak);
    const bedLampBase = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.085, 14), mTerracotta));
    bedLampBase.position.set(rx(5.44), 1.08, rz(0.56));
    const bedLampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.118, 0.16, 16), mLampShade);
    bedLampShade.position.set(rx(5.44), 1.25, rz(0.56));
    wallRightGroup.add(bedLampBase, bedLampShade);

    // ================= 9. WIDE OPEN CENTER LOUNGE =================
    const rugMesh = castRec(
      new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.025, 2.22, 2, 0.01), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 })),
      false,
      true
    );
    rugMesh.position.set(rx(2.9), 0.018, rz(3.85));
    roomRoot.add(rugMesh);

    const pouf = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.34, 24), mRust));
    pouf.scale.set(1, 0.95, 1);
    pouf.position.set(rx(3.56), 0.19, rz(3.74));
    roomRoot.add(pouf);

    const armGroup = new THREE.Group();
    armGroup.position.set(rx(2.15), 0, rz(4.22));
    armGroup.rotation.y = 0.48;
    const armSeat = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.25, 0.88, 4, 0.095), mVelvet));
    armSeat.position.y = 0.35;
    const armCush = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.15, 0.74, 4, 0.07), mDuvet));
    armCush.position.set(0, 0.51, 0.04);
    const armBack = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.58, 0.25, 4, 0.105), mVelvet));
    armBack.position.set(0, 0.7, -0.32);
    armBack.rotation.x = -0.14;
    const armL = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.34, 0.84, 4, 0.085), mVelvet));
    armL.position.set(-0.4, 0.54, 0);
    const armR = armL.clone();
    armR.position.x = 0.4;
    const armThrow = castRec(new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.34, 0.34, 3, 0.065), mOchre));
    armThrow.position.set(0.31, 0.74, -0.24);
    [
      [-0.35, -0.33], [0.35, -0.33], [-0.35, 0.33], [0.35, 0.33],
    ].forEach(([lx, lz]) => {
      const l = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.019, 0.25, 10), mWalnut));
      l.position.set(lx, 0.125, lz);
      armGroup.add(l);
    });
    armGroup.add(armSeat, armCush, armBack, armL, armR, armThrow);
    roomRoot.add(armGroup);

    const plantGroup = new THREE.Group();
    plantGroup.position.set(rx(4.56), 0, rz(2.9));
    const pot = castRec(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.31, 16), mTerracotta));
    pot.position.y = 0.16;
    plantGroup.add(pot);
    const foliageCluster = new THREE.Group();
    foliageCluster.position.y = 0.31;
    [
      [0, 0.46, 0, 0.18],
      [-0.21, 0.37, 0.09, 0.15],
      [0.22, 0.35, -0.07, 0.16],
      [0.07, 0.31, 0.21, 0.14],
      [-0.14, 0.27, -0.18, 0.14],
      [0.16, 0.54, 0.11, 0.13],
    ].forEach(([lx, ly, lz, lr]) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, ly, 6), new THREE.MeshStandardMaterial({ color: '#4B6B44' }));
      stem.position.set(lx * 0.5, ly * 0.5, lz * 0.5);
      stem.lookAt(lx, ly, lz);
      const lf = castRec(new THREE.Mesh(new THREE.SphereGeometry(lr, 12, 12), mFoliage));
      lf.scale.set(1.25, 0.65, 0.9);
      lf.position.set(lx, ly, lz);
      foliageCluster.add(stem, lf);
    });
    plantGroup.add(foliageCluster);
    roomRoot.add(plantGroup);

    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(rx(2.96), 2.68, rz(3.05));
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.72, 6), mCharcoal);
    cord.position.y = 0.46;
    const lanternOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 20), mLantern);
    lanternOrb.scale.set(1.06, 0.88, 1.06);
    lanternGroup.add(cord, lanternOrb);
    roomRoot.add(lanternGroup);

    // ================= 10. ADORABLE 3D LILI THE CAT =================
    const liliGroup = new THREE.Group();
    const mCatCream = new THREE.MeshStandardMaterial({ color: '#F7ECE0', roughness: 0.92 });
    const mCatGinger = new THREE.MeshStandardMaterial({ color: '#D6864E', roughness: 0.92 });
    const mCatCocoa = new THREE.MeshStandardMaterial({ color: '#5A4337', roughness: 0.92 });
    const mCatPink = new THREE.MeshStandardMaterial({ color: '#E8A199', roughness: 0.85 });

    const liliBodyGroup = new THREE.Group();
    const lBody = castRec(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), mCatCream));
    lBody.scale.set(1.32, 0.84, 0.96);
    lBody.position.y = 0.12;
    const lPatch1 = new THREE.Mesh(new THREE.SphereGeometry(0.108, 12, 12), mCatGinger);
    lPatch1.position.set(-0.04, 0.155, 0.03);
    const lPatch2 = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 12), mCatCocoa);
    lPatch2.position.set(-0.11, 0.135, -0.05);

    const lHeadGroup = new THREE.Group();
    lHeadGroup.position.set(0.165, 0.225, 0);
    const lHead = castRec(new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), mCatCream));
    const earGeo = new THREE.ConeGeometry(0.046, 0.092, 4);
    const earL = new THREE.Mesh(earGeo, mCatGinger);
    earL.position.set(-0.02, 0.114, 0.068);
    earL.rotation.x = 0.2;
    const earR = new THREE.Mesh(earGeo, mCatCocoa);
    earR.position.set(-0.02, 0.114, -0.068);
    earR.rotation.x = -0.2;
    const lNose = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), mCatPink);
    lNose.position.set(0.108, -0.005, 0);
    const mEyeDark = new THREE.MeshBasicMaterial({ color: '#241B15' });
    const lEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), mEyeDark);
    lEyeL.position.set(0.096, 0.022, 0.048);
    const lEyeR = lEyeL.clone();
    lEyeR.position.z = -0.048;
    const pawL = castRec(new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), mCatCream));
    pawL.scale.set(1.3, 0.65, 0.9);
    pawL.position.set(0.155, 0.034, 0.06);
    const pawR = pawL.clone();
    pawR.position.z = -0.06;
    lHeadGroup.add(lHead, earL, earR, lNose, lEyeL, lEyeR);

    const lTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.2, 6, 10), mCatGinger);
    lTail.position.set(-0.22, 0.145, 0);
    lTail.rotation.z = 0.72;

    const liliBowl = new THREE.Group();
    liliBowl.position.set(0.35, 0.032, 0);
    const bowlCup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.052, 14), mTerracotta);
    const bowlFood = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.01, 12), mWalnut);
    bowlFood.position.y = 0.024;
    liliBowl.add(bowlCup, bowlFood);
    liliBowl.visible = false;

    const liliYarn = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), mOchre);
    liliYarn.position.set(0.36, 0.07, 0.05);
    liliYarn.visible = false;

    const liliHeart = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), new THREE.MeshBasicMaterial({ color: '#D46E57' }));
    liliHeart.position.set(0.17, 0.45, 0);
    liliHeart.visible = false;

    liliBodyGroup.add(lBody, lPatch1, lPatch2, pawL, pawR, lHeadGroup, lTail);
    liliGroup.add(liliBodyGroup, liliBowl, liliYarn, liliHeart);
    roomRoot.add(liliGroup);
    tagHotspot(liliGroup, 'lili');

    // ================= 11. REAL-TIME 4-PHASE FRANKFURT LIGHTING =================
    const hemiLight = new THREE.HemisphereLight('#FFF5E4', '#8A674D', 0.94);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFEED0', 1.4);
    sunLight.position.set(rx(3.2), 5.2, rz(-4.6));
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 18;
    sunLight.shadow.camera.left = -5.8;
    sunLight.shadow.camera.right = 5.8;
    sunLight.shadow.camera.top = 5.8;
    sunLight.shadow.camera.bottom = -5.8;
    sunLight.shadow.bias = -0.0012;
    scene.add(sunLight);

    const lanternLight = new THREE.PointLight('#FFCA7D', 1.45, 10.5, 1.3);
    lanternLight.position.set(rx(2.96), 2.52, rz(3.05));
    roomRoot.add(lanternLight);

    const deskLight = new THREE.PointLight('#FFC170', 1.0, 4.2, 1.5);
    deskLight.position.set(rx(2.16), 1.1, rz(0.42));
    roomRoot.add(deskLight);

    const bedLight = new THREE.PointLight('#FFBE6B', 0.95, 4.2, 1.5);
    bedLight.position.set(rx(5.26), 1.24, rz(0.62));
    wallRightGroup.add(bedLight);

    const floorLight = new THREE.PointLight('#FFC272', 1.25, 5.8, 1.4);
    floorLight.position.set(rx(4.42), 1.52, rz(5.12));
    roomRoot.add(floorLight);

    // ================= RAYCASTING =================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getHitHotspot = (clientX: number, clientY: number): HotspotId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      for (const hit of hits) {
        let visible = true;
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (!cur.visible) {
            visible = false;
            break;
          }
          cur = cur.parent;
        }
        if (visible && hit.object.userData.hotspot) {
          return hit.object.userData.hotspot as HotspotId;
        }
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hit = getHitHotspot(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      if (hit) {
        setHoveredInfo({ id: hit, x: e.clientX, y: e.clientY });
      } else {
        setHoveredInfo(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return;
      const hit = getHitHotspot(e.clientX, e.clientY);
      if (hit) {
        onSelectRef.current(hit);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // ================= ANIMATION LOOP =================
    let rafId = 0;
    let lastTvDraw = -1;
    const startMs = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = (performance.now() - startMs) / 1000;
      const st = stateRef.current;
      const phase = TIME_PHASES[st.timePhase];

      // Live animated cartoon right on the 3D TV screen (~30fps)
      if (t - lastTvDraw > 0.032) {
        renderTvCartoonFrame(tvCtx, 320, 184, st.tvChannel, t);
        tvTex.needsUpdate = true;
        lastTvDraw = t;
      }

      if (camGoalRef.current.active) {
        camera.position.lerp(camGoalRef.current.pos, 0.068);
        controls.target.lerp(camGoalRef.current.target, 0.068);
        if (
          camera.position.distanceTo(camGoalRef.current.pos) < 0.02 &&
          controls.target.distanceTo(camGoalRef.current.target) < 0.02
        ) {
          camGoalRef.current.active = false;
        }
      }
      controls.update();

      const camOffset = camera.position.clone().sub(controls.target);
      wallFarGroup.visible = camOffset.z > -0.6;
      wallNearGroup.visible = camOffset.z < 0.6;
      wallLeftGroup.visible = camOffset.x > -0.6;
      wallRightGroup.visible = camOffset.x < 0.6;

      skyMat.color.set(phase.skyTop);
      facadeMat.color.set(phase.facadeColor);
      oppWinMats.forEach((wm, idx) => {
        const lit = phase.litWindowsRatio >= [0.1, 0.45, 0.2, 0.55, 0.08, 0.35][idx];
        wm.color.set(lit ? '#F5C26E' : phase.facadeShadow);
      });

      const isNight = st.timePhase === 'midnight';
      const isTwilight = st.timePhase === 'twilight';
      hemiLight.intensity = isNight ? 0.36 : isTwilight ? 0.55 : st.timePhase === 'morning' ? 0.96 : 1.08;
      hemiLight.color.set(isNight ? '#6E85B0' : isTwilight ? '#8B92B8' : '#FFF7E8');
      sunLight.intensity = isNight ? 0.22 : isTwilight ? 0.55 : st.timePhase === 'morning' ? 1.55 : 1.35;
      sunLight.color.set(phase.sunbeamColor);

      const lampBoost = 0.3 + phase.lampGlow * 1.6;
      lanternLight.intensity = lampBoost * 1.55;
      deskLight.intensity = lampBoost * 1.05;
      bedLight.intensity = lampBoost * 0.95;
      floorLight.intensity = lampBoost * 1.3;
      mLampShade.emissiveIntensity = 0.18 + phase.lampGlow * 0.85;
      mLantern.emissiveIntensity = 0.22 + phase.lampGlow * 0.95;

      lanternGroup.rotation.z = Math.sin(t * 0.85) * 0.035;
      foliageCluster.rotation.z = Math.sin(t * 1.1) * 0.025;
      candleFlames.forEach((fl, i) => {
        fl.scale.y = 0.92 + Math.sin(t * 8 + i * 2.1) * 0.14;
      });

      decemberGroup.visible = st.isDecember;
      if (st.isDecember) {
        const pos = snowGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < snowCount; i++) {
          let sy = pos.getY(i) - 0.0045;
          if (sy < 0.98) sy = 2.6;
          pos.setY(i, sy);
        }
        pos.needsUpdate = true;
      }

      if (st.isPlayingMusic) {
        vinylGroup.rotation.y -= 0.035;
      }
      const targetArmAngle = st.isPlayingMusic ? 0.32 : 0.0;
      tonearmPivot.rotation.y += (targetArmAngle - tonearmPivot.rotation.y) * 0.08;

      spideyGroup.visible = !st.spideySwinging;

      if (st.liliSpot === 'bed') {
        liliGroup.position.set(rx(4.78), 0.65, rz(1.92));
        liliGroup.rotation.y = -2.35;
      } else if (st.liliSpot === 'armchair') {
        liliGroup.position.set(rx(2.15), 0.58, rz(4.22));
        liliGroup.rotation.y = 0.55;
      } else {
        liliGroup.position.set(rx(2.98), 0.97, rz(0.02));
        liliGroup.rotation.y = 1.65;
      }

      const isPet = st.liliAction === 'pet';
      const isFeed = st.liliAction === 'feed';
      const isPlay = st.liliAction === 'play';
      liliBodyGroup.scale.y = isPet ? 1.03 + Math.sin(t * 22) * 0.025 : 1 + Math.sin(t * 2.2) * 0.03;
      lTail.rotation.x = Math.sin(t * (isPlay ? 9 : 2.1)) * 0.25;
      lHeadGroup.rotation.z = isFeed ? -0.35 : isPlay ? 0.16 : 0;
      liliBowl.visible = isFeed;
      liliYarn.visible = isPlay;
      if (isPlay) {
        liliYarn.position.y = 0.07 + Math.abs(Math.sin(t * 5.5)) * 0.07;
      }
      liliHeart.visible = isPet;
      if (isPet) {
        liliHeart.position.y = 0.39 + ((t * 0.35) % 0.22);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      controls.removeEventListener('start', stopGlide);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="room-3d-wrap">
      <div ref={mountRef} className="room-3d-canvas" aria-label="Interactive 3D Cozy Diorama of Amir's Room" />

      <div className="room-3d-hint mono-stamp" aria-hidden="true">
        Drag to orbit 360° · Scroll to zoom · Click any object
      </div>

      {hoveredInfo && (
        <div
          className="hover-3d-tag"
          style={{ left: hoveredInfo.x, top: hoveredInfo.y - 18 }}
          aria-hidden="true"
        >
          <strong>{LABELS[hoveredInfo.id].title}</strong>
          <span>{LABELS[hoveredInfo.id].sub}</span>
        </div>
      )}
    </div>
  );
};
