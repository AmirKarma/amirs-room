import * as T from 'three';

function createWebSplatTexture(): T.CanvasTexture {
  const s = 128;
  const c = Object.assign(document.createElement('canvas'), { width: s, height: s });
  const ctx = c.getContext('2d')!;
  const cx = s * 0.5;
  const cy = s * 0.5;

  // Soft translucent silk glow center
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 48);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  glow.addColorStop(0.35, 'rgba(244, 240, 232, 0.55)');
  glow.addColorStop(1, 'rgba(244, 240, 232, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, s, s);

  // Delicate radiating silk anchor splat strands
  ctx.strokeStyle = 'rgba(255, 252, 246, 0.92)';
  ctx.lineCap = 'round';
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.2;
    const len = 32 + (i % 2) * 18;
    ctx.lineWidth = i % 2 === 0 ? 3.2 : 2.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  // Tiny scalloped web ring inside the splat
  ctx.lineWidth = 1.8;
  for (const r of [16, 28]) {
    ctx.beginPath();
    for (let i = 0; i < spokes; i++) {
      const a0 = (i / spokes) * Math.PI * 2 + 0.2;
      const a1 = ((i + 1) / spokes) * Math.PI * 2 + 0.2;
      const am = (a0 + a1) * 0.5;
      ctx.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r);
      ctx.quadraticCurveTo(cx + Math.cos(am) * r * 0.78, cy + Math.sin(am) * r * 0.78, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
    }
    ctx.stroke();
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/**
 * Camera-facing pearlescent multi-segment spider-silk line with animated shoot extension,
 * subtle tension sag, and a ceiling anchor web-splat star.
 */
export function createShelfSilk() {
  const segs = 8;
  const bands = [-1, -0.38, 0.38, 1];
  const rowVerts = bands.length;
  const vertCount = (segs + 1) * rowVerts;

  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(vertCount * 3), 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', positions);

  const edgeCol = new T.Color('#8f8882');
  const coreCol = new T.Color('#ffffff');
  const colors: number[] = [];
  for (let r = 0; r <= segs; r++) {
    for (let b = 0; b < rowVerts; b++) {
      const c = b === 0 || b === rowVerts - 1 ? edgeCol : coreCol;
      colors.push(c.r, c.g, c.b);
    }
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));

  const indices: number[] = [];
  for (let r = 0; r < segs; r++) {
    const a0 = r * rowVerts;
    const b0 = (r + 1) * rowVerts;
    for (let b = 0; b < rowVerts - 1; b++) {
      indices.push(a0 + b, b0 + b, a0 + b + 1, a0 + b + 1, b0 + b, b0 + b + 1);
    }
  }
  geometry.setIndex(indices);

  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    toneMapped: false,
  });

  const lineMesh = new T.Mesh(geometry, material);
  lineMesh.name = 'Collectible silk line';
  lineMesh.frustumCulled = false;

  // Ceiling anchor web-splat star
  const splatTex = createWebSplatTexture();
  const splatGeo = new T.PlaneGeometry(0.11, 0.11);
  splatGeo.rotateX(Math.PI / 2); // faces downward from the ceiling!
  const splatMat = new T.MeshBasicMaterial({
    map: splatTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const splatMesh = new T.Mesh(splatGeo, splatMat);
  splatMesh.name = 'Collectible silk splat';
  splatMesh.frustumCulled = false;

  const group = new T.Group();
  group.name = 'Collectible silk assembly';
  group.visible = false;
  group.add(lineMesh, splatMesh);

  const axis = new T.Vector3(), viewer = new T.Vector3(), side = new T.Vector3(), tip = new T.Vector3(), pt = new T.Vector3();

  return {
    mesh: group,
    update(wrist: T.Vector3, anchor: T.Vector3, camera: T.Camera, tension: number, shoot = 1) {
      const ext = T.MathUtils.clamp(shoot, 0, 1);
      tip.lerpVectors(wrist, anchor, ext);
      axis.subVectors(tip, wrist);
      viewer.lerpVectors(wrist, tip, 0.5).negate().add(camera.position);
      side.crossVectors(axis, viewer);
      if (side.lengthSq() < 1e-8) side.crossVectors(axis, camera.up);
      const halfWidth = T.MathUtils.clamp(viewer.length() * 0.00085, 0.0042, 0.0115);
      side.normalize().multiplyScalar(halfWidth);

      // Tiny organic slack curve while shooting or releasing, razor-taut at tension = 1
      const slack = (1 - tension) * 0.028 * ext;
      for (let r = 0; r <= segs; r++) {
        const f = r / segs;
        pt.lerpVectors(wrist, tip, f);
        pt.y -= Math.sin(f * Math.PI) * slack;
        const taper = T.MathUtils.lerp(1.0, 0.72, f);
        for (let b = 0; b < rowVerts; b++) {
          const idx = r * rowVerts + b;
          positions.setXYZ(
            idx,
            pt.x + side.x * bands[b] * taper,
            pt.y + side.y * bands[b] * taper,
            pt.z + side.z * bands[b] * taper,
          );
        }
      }
      material.opacity = T.MathUtils.clamp(tension * 0.96, 0, 0.96);
      positions.needsUpdate = true;

      // Show ceiling splat once the shot reaches the anchor
      const splatVis = ext > 0.92 ? T.MathUtils.clamp((ext - 0.92) / 0.08, 0, 1) * tension : 0;
      splatMesh.visible = splatVis > 0.02;
      if (splatMesh.visible) {
        splatMesh.position.copy(anchor);
        splatMesh.scale.setScalar(0.65 + 0.35 * splatVis);
        splatMat.opacity = splatVis * 0.86;
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      splatGeo.dispose();
      splatMat.dispose();
      splatTex.dispose();
    },
  };
}
