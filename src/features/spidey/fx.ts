import * as T from 'three';

function createSpiderSenseTexture(): T.CanvasTexture {
  const s = 256;
  const c = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const ctx = c.getContext('2d')!;
  const cx = s * 0.5;
  const cy = s * 0.5;

  // 6 iconic Spider-Verse comic zigzag tingle bolts radiating cleanly around his head
  const angles = [-2.55, -1.92, -1.22, -0.58, 0.08, 3.06];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const px = -sin;
    const py = cos;
    const r0 = 46;
    const r1 = 70;
    const r2 = 88;
    const r3 = 114;
    const zig = i % 2 === 0 ? 11 : -11;

    const traceBolt = () => {
      ctx.beginPath();
      ctx.moveTo(cx + cos * r0, cy + sin * r0);
      ctx.lineTo(cx + cos * r1 + px * zig, cy + sin * r1 + py * zig);
      ctx.lineTo(cx + cos * r2 - px * zig * 0.85, cy + sin * r2 - py * zig * 0.85);
      ctx.lineTo(cx + cos * r3 + px * zig * 0.4, cy + sin * r3 + py * zig * 0.4);
    };

    // Subtle dark comic ink outer halo so bolts pop cleanly against light plaster walls!
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = 'rgba(42, 28, 20, 0.82)';
    ctx.lineWidth = 10.5;
    traceBolt();
    ctx.stroke();

    // Warm electric comic gold fill
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 6.2;
    traceBolt();
    ctx.stroke();

    // Crisp bright cream-white inner highlight
    ctx.strokeStyle = '#fffef4';
    ctx.lineWidth = 2.4;
    traceBolt();
    ctx.stroke();
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function createLandingPuffTexture(): T.CanvasTexture {
  const s = 128;
  const c = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const ctx = c.getContext('2d')!;
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Soft expanding ring of tiny oak-shelf dust puffs
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const r = 34 + (i % 2) * 8;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const puff = ctx.createRadialGradient(x, y, 1, x, y, 16);
    puff.addColorStop(0, 'rgba(246, 236, 216, 0.72)');
    puff.addColorStop(0.55, 'rgba(218, 198, 168, 0.34)');
    puff.addColorStop(1, 'rgba(218, 198, 168, 0)');
    ctx.fillStyle = puff;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle crisp shockwave halo
  ctx.strokeStyle = 'rgba(255, 248, 234, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/**
 * Lightweight 3D Spider-Verse comic FX bundle:
 *  - Camera-facing jagged Spider-Sense lightning halo around his mask
 *  - Expanding shelf dust ring burst for 3-point superhero landings
 */
export function createSpideyFx() {
  const group = new T.Group();
  group.name = 'SpideyComicFx';

  const senseTex = createSpiderSenseTexture();
  const senseGeo = new T.PlaneGeometry(0.24, 0.24);
  const senseMat = new T.MeshBasicMaterial({
    map: senseTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const senseMesh = new T.Mesh(senseGeo, senseMat);
  senseMesh.visible = false;
  senseMesh.frustumCulled = false;
  group.add(senseMesh);

  const puffTex = createLandingPuffTexture();
  const puffGeo = new T.PlaneGeometry(0.32, 0.32);
  puffGeo.rotateX(-Math.PI / 2);
  const puffMat = new T.MeshBasicMaterial({
    map: puffTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const puffMesh = new T.Mesh(puffGeo, puffMat);
  puffMesh.visible = false;
  puffMesh.frustumCulled = false;
  group.add(puffMesh);

  return {
    group,
    updateSense(headCenter: T.Vector3, camera: T.Camera, intensity: number, clock: number) {
      const k = T.MathUtils.clamp(intensity, 0, 1);
      senseMesh.visible = k > 0.02;
      if (!senseMesh.visible) return;
      senseMesh.position.copy(headCenter);
      senseMesh.quaternion.copy(camera.quaternion);
      // Snappy Spider-Verse stepped comic jitter (~14 Hz)
      const step = Math.floor(clock * 14);
      const jitterRot = ((step % 3) - 1) * 0.11;
      const jitterScale = 0.88 + 0.22 * k + (step % 2) * 0.05;
      senseMesh.rotateZ(jitterRot);
      senseMesh.scale.setScalar(jitterScale);
      senseMat.opacity = k * 0.96;
    },
    updateLandingPuff(shelfPos: T.Vector3, progress: number) {
      const p = T.MathUtils.clamp(progress, 0, 1);
      puffMesh.visible = p > 0.005 && p < 0.995;
      if (!puffMesh.visible) return;
      const ease = 1 - (1 - p) ** 2.4;
      puffMesh.position.set(shelfPos.x, shelfPos.y + 0.004, shelfPos.z + 0.01);
      puffMesh.scale.setScalar(0.35 + 1.15 * ease);
      puffMat.opacity = Math.sin(Math.min(1, p / 0.18) * Math.PI * 0.5) * (1 - p) ** 1.3 * 0.85;
    },
    hideAll() {
      senseMesh.visible = false;
      puffMesh.visible = false;
    },
    dispose() {
      senseGeo.dispose();
      senseMat.dispose();
      senseTex.dispose();
      puffGeo.dispose();
      puffMat.dispose();
      puffTex.dispose();
    },
  };
}
