import * as THREE from 'three';

/**
 * Procedural hyper-realistic material upgrades for Zuckerwatte's GLB model:
 * - Seamless velvety directional fur micro-bump map + MeshPhysicalMaterial velvet sheen halo
 * - Luminous fibrous golden-amber clearcoat cat irises + wet specular cornea pupils
 * - Damp rose-leather pink nose with subtle clearcoat
 * - Soft velvety inner ears, suede pink paw pads & crisp warm-ivory whiskers
 */

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createFurBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const rng = makeRng(44921);
  // Layered fine silky hair strands (tiled cleanly across UV wrap edges)
  for (let i = 0; i < 3400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 5 + rng() * 11;
    const angle = (rng() - 0.5) * 0.42;
    const bright = rng() > 0.48;
    const v = bright ? Math.floor(150 + rng() * 75) : Math.floor(45 + rng() * 65);
    const alpha = 0.22 + rng() * 0.26;
    ctx.strokeStyle = `rgba(${v},${v},${v},${alpha.toFixed(2)})`;
    ctx.lineWidth = 0.7 + rng() * 0.85;
    const dx = Math.sin(angle) * len;
    const dy = Math.cos(angle) * len;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -16 || x + ox > size + 16 || y + oy < -16 || y + oy > size + 16) continue;
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.lineTo(x + ox + dx, y + oy + dy);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.anisotropy = 4;
  return tex;
}

function createAmberIrisTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.5);
  grad.addColorStop(0, '#F5C45E');
  grad.addColorStop(0.45, '#D48A28');
  grad.addColorStop(0.82, '#9A5714');
  grad.addColorStop(1, '#3D2008');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate radial feline iris fibers + subtle sunlit amber flecks
  const rng = makeRng(88213);
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2 + (rng() - 0.5) * 0.04;
    const r0 = size * (0.12 + rng() * 0.08);
    const r1 = size * (0.36 + rng() * 0.13);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 228, 146, 0.34)' : 'rgba(92, 46, 8, 0.25)';
    ctx.lineWidth = 1.1 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export interface CatMaterialHandles {
  irisMaterial?: THREE.MeshPhysicalMaterial;
  pupilMaterial?: THREE.MeshPhysicalMaterial;
  setHunterGlow: (amount: number) => void;
  dispose: () => void;
}

/**
 * Upgrades the GLB cat's materials in-place into soft velvet-fur & glassy-eye MeshPhysicalMaterials.
 * Returns handles for subtle real-time eye sheen & clean resource disposal.
 */
export function upgradeZuckerwatteMaterials(sceneRoot: THREE.Object3D): CatMaterialHandles {
  const furBump = createFurBumpTexture();
  const irisTex = createAmberIrisTexture();
  const createdMaterials: THREE.Material[] = [];
  const upgradedMap = new Map<THREE.Material, THREE.Material>();

  let irisMaterial: THREE.MeshPhysicalMaterial | undefined;
  let pupilMaterial: THREE.MeshPhysicalMaterial | undefined;

  const upgradeOne = (src: THREE.Material): THREE.Material => {
    const cached = upgradedMap.get(src);
    if (cached) return cached;
    if (!(src instanceof THREE.MeshStandardMaterial)) return src;

    const name = src.name;
    let next: THREE.MeshPhysicalMaterial | null = null;

    if (name === 'Lili_Coat') {
      next = new THREE.MeshPhysicalMaterial({
        name,
        color: src.color.clone(),
        map: src.map,
        bumpMap: furBump,
        bumpScale: 0.0022,
        roughness: 0.9,
        metalness: 0.0,
        sheen: 0.72,
        sheenRoughness: 0.68,
        sheenColor: new THREE.Color('#FFF3DF'),
        envMapIntensity: 0.42,
      });
    } else if (name === 'Lili_InnerEar' || name === 'Lili_Eyelid') {
      next = new THREE.MeshPhysicalMaterial({
        name,
        color: src.color.clone(),
        roughness: 0.88,
        metalness: 0.0,
        sheen: 0.5,
        sheenRoughness: 0.72,
        sheenColor: new THREE.Color(name === 'Lili_InnerEar' ? '#FFD6C8' : '#FFF1DF'),
        envMapIntensity: 0.35,
      });
    } else if (name === 'Lili_Nose') {
      next = new THREE.MeshPhysicalMaterial({
        name,
        color: src.color.clone().lerp(new THREE.Color('#D57B75'), 0.2),
        roughness: 0.32,
        metalness: 0.0,
        clearcoat: 0.82,
        clearcoatRoughness: 0.2,
        envMapIntensity: 0.9,
      });
    } else if (name === 'Lili_Eye_Iris') {
      next = new THREE.MeshPhysicalMaterial({
        name,
        color: new THREE.Color('#F3BE62'),
        map: irisTex,
        emissive: new THREE.Color('#6E3E0B'),
        emissiveIntensity: 0.16,
        roughness: 0.06,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        envMapIntensity: 1.5,
      });
      irisMaterial = next;
    } else if (name === 'Lili_Eye_Pupil') {
      next = new THREE.MeshPhysicalMaterial({
        name,
        color: new THREE.Color('#090706'),
        roughness: 0.03,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        envMapIntensity: 1.75,
      });
      pupilMaterial = next;
    } else if (name === 'Lili_Eye_Rim') {
      next = new THREE.MeshPhysicalMaterial({
        name,
        color: src.color.clone(),
        roughness: 0.22,
        metalness: 0.0,
        clearcoat: 0.7,
        clearcoatRoughness: 0.12,
      });
    } else if (name === 'Lili_PawPads') {
      next = new THREE.MeshPhysicalMaterial({
        name,
        color: src.color.clone(),
        roughness: 0.62,
        metalness: 0.0,
        clearcoat: 0.2,
        clearcoatRoughness: 0.45,
      });
    } else if (name === 'Lili_Whiskers') {
      next = new THREE.MeshPhysicalMaterial({
        name,
        color: new THREE.Color('#FFF8EE'),
        roughness: 0.42,
        metalness: 0.0,
        sheen: 0.3,
        sheenColor: new THREE.Color('#FFFFFF'),
      });
    }

    if (next) {
      upgradedMap.set(src, next);
      createdMaterials.push(next);
      // Dispose replaced source standard material (preserving its shared map texture!)
      src.map = null;
      src.dispose();
      return next;
    }
    return src;
  };

  sceneRoot.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(upgradeOne);
    } else if (obj.material) {
      obj.material = upgradeOne(obj.material);
    }
  });

  return {
    irisMaterial,
    pupilMaterial,
    setHunterGlow(amount: number) {
      const a = THREE.MathUtils.clamp(amount, 0, 1);
      if (irisMaterial) {
        irisMaterial.emissiveIntensity = 0.16 + a * 0.22;
      }
      if (pupilMaterial) {
        pupilMaterial.envMapIntensity = 1.75 + a * 0.45;
      }
    },
    dispose() {
      createdMaterials.forEach((m) => m.dispose());
      furBump.dispose();
      irisTex.dispose();
    },
  };
}
