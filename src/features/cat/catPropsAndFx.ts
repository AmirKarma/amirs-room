import * as THREE from 'three';

function createHeartTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  ctx.save();
  ctx.translate(s / 2, s / 2 + 4);
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.bezierCurveTo(-24, 2, -26, -20, -11, -20);
  ctx.bezierCurveTo(-3, -20, 0, -13, 0, -10);
  ctx.bezierCurveTo(0, -13, 3, -20, 11, -20);
  ctx.bezierCurveTo(26, -20, 24, 2, 0, 16);
  ctx.closePath();

  const grad = ctx.createRadialGradient(-4, -8, 2, 0, 0, 26);
  grad.addColorStop(0, '#FFA89A');
  grad.addColorStop(0.55, '#D86353');
  grad.addColorStop(1, '#A53D30');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 244, 232, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createZzzTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  ctx.font = 'italic 600 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F6ECDC';
  ctx.strokeStyle = 'rgba(56, 42, 32, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeText('z', s / 2, s / 2);
  ctx.fillText('z', s / 2, s / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExclaimTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);
  ctx.font = '800 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#362318';
  ctx.lineWidth = 6;
  ctx.strokeText('!', s / 2, s / 2 + 2);
  ctx.fillStyle = '#F7C96B';
  ctx.fillText('!', s / 2, s / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDustTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s * 0.46);
  g.addColorStop(0, 'rgba(248, 236, 214, 0.92)');
  g.addColorStop(0.5, 'rgba(222, 198, 164, 0.45)');
  g.addColorStop(1, 'rgba(222, 198, 164, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLaserGlowTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s * 0.48);
  g.addColorStop(0, 'rgba(255, 245, 245, 1)');
  g.addColorStop(0.18, 'rgba(255, 42, 54, 0.96)');
  g.addColorStop(0.45, 'rgba(255, 24, 38, 0.42)');
  g.addColorStop(1, 'rgba(255, 18, 30, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createYarnTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  const b = document.createElement('canvas');
  b.width = b.height = s;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#C68D3E';
  ctx.fillRect(0, 0, s, s);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, s, s);

  // Overlapping criss-crossed thick wool yarn strands
  for (let pass = 0; pass < 4; pass++) {
    const angle = (pass * Math.PI) / 4 + 0.18;
    ctx.save();
    bctx.save();
    ctx.translate(s / 2, s / 2);
    bctx.translate(s / 2, s / 2);
    ctx.rotate(angle);
    bctx.rotate(angle);
    for (let y = -s; y <= s; y += 9) {
      ctx.strokeStyle = y % 18 === 0 ? '#DCA656' : '#A97028';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(-s, y);
      ctx.lineTo(s, y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 238, 198, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-s, y - 1.4);
      ctx.lineTo(s, y - 1.4);
      ctx.stroke();

      bctx.strokeStyle = '#E0E0E0';
      bctx.lineWidth = 3.8;
      bctx.beginPath();
      bctx.moveTo(-s, y);
      bctx.lineTo(s, y);
      bctx.stroke();
    }
    ctx.restore();
    bctx.restore();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

interface FloatingParticle {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  age: number;
  life: number;
  start: THREE.Vector3;
  vel: THREE.Vector3;
  sway: number;
  size: number;
}

export function createZuckerwattePropsAndFx() {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { geometries.push(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T): T => { materials.push(m); return m; };

  const heartTex = createHeartTexture();
  const zzzTex = createZzzTexture();
  const exclaimTex = createExclaimTexture();
  const dustTex = createDustTexture();
  const laserTex = createLaserGlowTexture();
  const yarnTex = createYarnTexture();
  textures.push(heartTex, zzzTex, exclaimTex, dustTex, laserTex, yarnTex.map, yarnTex.bumpMap);

  // =========================================================================
  // 1. HANDCRAFTED CERAMIC TREAT BOWL + SCULPTED KIBBLE NUGGETS (local to cat)
  // =========================================================================
  const localGroup = new THREE.Group();
  localGroup.name = 'zuckerwatte-props-local';

  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(0.215, 0, 0.015);
  bowlGroup.visible = false;
  localGroup.add(bowlGroup);

  const mBowlOuter = trackMat(new THREE.MeshStandardMaterial({ color: '#B86246', roughness: 0.42, metalness: 0.04 }));
  const mBowlInner = trackMat(new THREE.MeshStandardMaterial({ color: '#F2E7D4', roughness: 0.28, metalness: 0.02 }));
  const mKibble = trackMat(new THREE.MeshStandardMaterial({ color: '#6E452C', roughness: 0.85 }));

  const bowlPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.068, 0),
    new THREE.Vector2(0.076, 0.036),
    new THREE.Vector2(0.072, 0.042),
    new THREE.Vector2(0.062, 0.042),
    new THREE.Vector2(0.056, 0.012),
    new THREE.Vector2(0.001, 0.012),
  ];
  const bowlMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bowlPts, 24)), mBowlOuter);
  bowlMesh.castShadow = bowlMesh.receiveShadow = true;
  bowlGroup.add(bowlMesh);

  const bowlGlaze = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.058, 20)), mBowlInner);
  bowlGlaze.rotation.x = -Math.PI / 2;
  bowlGlaze.position.y = 0.014;
  bowlGroup.add(bowlGlaze);

  const kibbleGeo = trackGeo(new THREE.DodecahedronGeometry(0.0095, 0));
  const kibbles: THREE.Mesh[] = [];
  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * Math.PI * 2 + (i % 2) * 0.3;
    const rad = i < 4 ? 0.014 : 0.033;
    const k = new THREE.Mesh(kibbleGeo, mKibble);
    k.position.set(Math.cos(ang) * rad, 0.021 + (i < 4 ? 0.009 : 0.002), Math.sin(ang) * rad);
    k.scale.set(1.15, 0.72, 0.92);
    k.rotation.set(i * 0.7, ang, i * 0.4);
    bowlGroup.add(k);
    kibbles.push(k);
  }

  // =========================================================================
  // 2. HAND-WOUND TEXTURED OCHRE YARN BALL + ROLLING RIBBON TAIL
  // =========================================================================
  const yarnGroup = new THREE.Group();
  yarnGroup.position.set(0.31, 0.044, 0);
  yarnGroup.visible = false;
  localGroup.add(yarnGroup);

  const mYarn = trackMat(
    new THREE.MeshStandardMaterial({
      map: yarnTex.map,
      bumpMap: yarnTex.bumpMap,
      bumpScale: 0.0038,
      roughness: 0.88,
    })
  );
  const yarnBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 18, 16)), mYarn);
  yarnBall.castShadow = yarnBall.receiveShadow = true;
  yarnGroup.add(yarnBall);

  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, -0.038, 0.01),
    new THREE.Vector3(-0.07, -0.041, 0.04),
    new THREE.Vector3(-0.12, -0.04, 0.01),
    new THREE.Vector3(-0.16, -0.041, -0.03),
  ]);
  const yarnTail = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(ribbonCurve, 12, 0.0042, 5, false)), mYarn);
  yarnGroup.add(yarnTail);

  // =========================================================================
  // 3. LIVE INTERACTIVE RED LASER DOT (mounted in room world space!)
  // =========================================================================
  const worldGroup = new THREE.Group();
  worldGroup.name = 'zuckerwatte-fx-world';

  const laserGroup = new THREE.Group();
  laserGroup.visible = false;
  worldGroup.add(laserGroup);

  const mLaserHalo = trackMat(
    new THREE.MeshBasicMaterial({
      map: laserTex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const laserDot = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.11, 0.11)), mLaserHalo);
  laserDot.rotation.x = -Math.PI / 2;
  laserDot.renderOrder = 8;
  laserGroup.add(laserDot);

  const mLaserCore = trackMat(new THREE.MeshBasicMaterial({ color: '#FFF0F0', depthWrite: false }));
  const laserCore = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.012, 16)), mLaserCore);
  laserCore.rotation.x = -Math.PI / 2;
  laserCore.position.y = 0.002;
  laserCore.renderOrder = 9;
  laserGroup.add(laserCore);

  // =========================================================================
  // 4. POOLED 3D FX (HEARTS, SLEEP ZZZ, DUST PUFFS, STARTLE !)
  // =========================================================================
  const makePool = (parent: THREE.Group, tex: THREE.Texture, count: number, color = '#FFFFFF'): FloatingParticle[] => {
    const out: FloatingParticle[] = [];
    for (let i = 0; i < count; i++) {
      const mat = trackMat(
        new THREE.SpriteMaterial({
          map: tex,
          color,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 7;
      parent.add(sprite);
      out.push({
        sprite,
        mat,
        age: 99,
        life: 1,
        start: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        sway: i * 1.4,
        size: 0.06,
      });
    }
    return out;
  };

  const hearts = makePool(worldGroup, heartTex, 6);
  const zzzs = makePool(worldGroup, zzzTex, 4);
  const dusts = makePool(worldGroup, dustTex, 7, '#F2E2C6');
  const exclaimMat = trackMat(
    new THREE.SpriteMaterial({
      map: exclaimTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const exclaimSprite = new THREE.Sprite(exclaimMat);
  exclaimSprite.visible = false;
  exclaimSprite.renderOrder = 9;
  worldGroup.add(exclaimSprite);

  let heartCursor = 0;
  let zzzCursor = 0;
  let dustCursor = 0;
  let heartTimer = 0;
  let zzzTimer = 0;
  let dustTimer = 0;
  let exclaimAge = 99;
  const exclaimLife = 0.85;
  let yarnZ = 0;
  let yarnSpin = 0;

  function emitHeart(worldHead: THREE.Vector3) {
    const p = hearts[heartCursor++ % hearts.length];
    p.age = 0;
    p.life = 1.35;
    p.start.set(
      worldHead.x + (Math.random() - 0.5) * 0.14,
      worldHead.y + 0.08,
      worldHead.z + (Math.random() - 0.5) * 0.14
    );
    p.vel.set((Math.random() - 0.5) * 0.06, 0.24 + Math.random() * 0.06, (Math.random() - 0.5) * 0.06);
    p.sway = Math.random() * Math.PI * 2;
    p.size = 0.064 + Math.random() * 0.024;
  }

  function emitZzz(worldHead: THREE.Vector3) {
    const p = zzzs[zzzCursor++ % zzzs.length];
    p.age = 0;
    p.life = 2.2;
    p.start.set(worldHead.x, worldHead.y + 0.08, worldHead.z);
    p.vel.set(0.03, 0.16, 0.02);
    p.sway = Math.random() * Math.PI * 2;
    p.size = 0.06 + (zzzCursor % 3) * 0.016;
  }

  function emitDust(worldFeet: THREE.Vector3) {
    const p = dusts[dustCursor++ % dusts.length];
    p.age = 0;
    p.life = 0.72;
    p.start.set(
      worldFeet.x + (Math.random() - 0.5) * 0.16,
      worldFeet.y + 0.03,
      worldFeet.z + (Math.random() - 0.5) * 0.16
    );
    p.vel.set((Math.random() - 0.5) * 0.14, 0.09 + Math.random() * 0.06, (Math.random() - 0.5) * 0.14);
    p.sway = Math.random() * Math.PI * 2;
    p.size = 0.09 + Math.random() * 0.04;
  }

  function triggerExclaim() {
    exclaimAge = 0;
  }

  function advancePool(pool: FloatingParticle[], dt: number, t: number, reduced: boolean) {
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (reduced || p.age >= p.life) {
        p.sprite.visible = false;
        continue;
      }
      p.age += dt;
      if (p.age >= p.life) {
        p.sprite.visible = false;
        continue;
      }
      const u = p.age / p.life;
      const ease = 1 - Math.pow(1 - u, 2);
      const fade = Math.min(1, u * 5) * Math.max(0, 1 - Math.pow(u, 1.8));
      p.sprite.visible = true;
      p.sprite.position.set(
        p.start.x + p.vel.x * ease + Math.sin(t * 3.1 + p.sway) * 0.022 * u,
        p.start.y + p.vel.y * ease,
        p.start.z + p.vel.z * ease
      );
      const sc = p.size * (0.72 + 0.42 * Math.sin(u * Math.PI));
      p.sprite.scale.set(sc, sc, 1);
      p.mat.opacity = 0.88 * fade;
    }
  }

  function update(opts: {
    dt: number;
    t: number;
    reduced: boolean;
    action: string;
    trick: string | null;
    sleeping: boolean;
    purring: boolean;
    movingFast: boolean;
    headWorld: THREE.Vector3;
    feetWorld: THREE.Vector3;
    laserPos: THREE.Vector3 | null;
  }) {
    const { dt, t, reduced, action, trick, sleeping, purring, movingFast, headWorld, feetWorld, laserPos } = opts;
    const safeDt = Math.min(0.08, Math.max(0.001, dt));

    // 1. Ceramic Treat Bowl
    bowlGroup.visible = action === 'feed' && !sleeping;
    if (bowlGroup.visible && !reduced) {
      kibbles.forEach((k, idx) => {
        k.position.y = 0.021 + (idx < 4 ? 0.009 : 0.002) + Math.max(0, Math.sin(t * 7.5 + idx * 1.3)) * 0.004;
      });
    }

    // 2. Rolling Yarn Ball (synced with Zuckerwatte's alternating paw swipes!)
    yarnGroup.visible = action === 'play' && !sleeping;
    if (yarnGroup.visible) {
      const targetZ = reduced ? 0.04 : Math.sin(t * 2.45) * 0.115;
      const dz = targetZ - yarnZ;
      yarnZ = targetZ;
      yarnSpin += dz / 0.044;
      const bounce = reduced ? 0 : Math.abs(Math.sin(t * 4.9)) * 0.018;
      yarnGroup.position.set(0.225 + Math.abs(yarnZ) * 0.14, 0.044 + bounce, yarnZ);
      yarnBall.rotation.x = yarnSpin;
      yarnBall.rotation.z = -yarnSpin * 0.35;
    }

    // 3. Live Interactive Laser Dot
    if (laserPos && action === 'laser') {
      laserGroup.visible = true;
      laserGroup.position.set(laserPos.x, laserPos.y + 0.014, laserPos.z);
      const pulse = reduced ? 1 : 0.9 + Math.sin(t * 22) * 0.14;
      laserDot.scale.setScalar(pulse);
    } else {
      laserGroup.visible = false;
    }

    // 4. Periodic FX emissions
    if (!reduced) {
      if (action === 'pet' || purring || (action === 'trick' && trick === 'biscuits')) {
        heartTimer -= safeDt;
        if (heartTimer <= 0) {
          emitHeart(headWorld);
          heartTimer = action === 'pet' ? 0.55 : 0.78;
        }
      } else {
        heartTimer = 0.15;
      }

      if (sleeping) {
        zzzTimer -= safeDt;
        if (zzzTimer <= 0) {
          emitZzz(headWorld);
          zzzTimer = 1.45;
        }
      } else {
        zzzTimer = 0.5;
      }

      if (movingFast || (action === 'trick' && trick === 'zoomies')) {
        dustTimer -= safeDt;
        if (dustTimer <= 0) {
          emitDust(feetWorld);
          dustTimer = 0.18;
        }
      } else {
        dustTimer = 0.08;
      }
    }

    advancePool(hearts, safeDt, t, reduced);
    advancePool(zzzs, safeDt, t, reduced);
    advancePool(dusts, safeDt, t, reduced);

    if (!reduced && exclaimAge < exclaimLife) {
      exclaimAge += safeDt;
      const u = Math.min(1, exclaimAge / exclaimLife);
      const pop = u < 0.25 ? u / 0.25 : 1;
      const fade = u > 0.65 ? (1 - u) / 0.35 : 1;
      exclaimSprite.visible = true;
      exclaimSprite.position.set(headWorld.x, headWorld.y + 0.16 + pop * 0.045, headWorld.z);
      const sc = 0.115 * (0.65 + 0.45 * pop);
      exclaimSprite.scale.set(sc, sc, 1);
      exclaimMat.opacity = 0.95 * fade;
    } else {
      exclaimSprite.visible = false;
    }
  }

  function dispose() {
    localGroup.removeFromParent();
    worldGroup.removeFromParent();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return {
    localGroup,
    worldGroup,
    emitHeart,
    emitDust,
    triggerExclaim,
    update,
    dispose,
  };
}
