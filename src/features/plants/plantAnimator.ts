import * as THREE from 'three';
import type { PlantId } from './catalog';

export interface IndoorPlantRigHandles {
  floorPlant: THREE.Group;
  floorFoliage: THREE.Group;
  floorLeafTiers: THREE.Mesh[];
  shelfPlant: THREE.Group;
  shelfVinesGroup: THREE.Group;
  shelfLeafTiers: THREE.Mesh[];
  sillVase: THREE.Group;
  sillSprigsGroup: THREE.Group;
}

interface MoteParticle {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  age: number;
  life: number;
  base: THREE.Vector3;
  vel: THREE.Vector3;
  swayPhase: number;
  swayAmp: number;
  size: number;
}

interface PlantBurstState {
  elapsed: number;
  duration: number;
  active: boolean;
  hoverBlend: number;
  seed: number;
  motes: MoteParticle[];
}

function createMoteTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, 'rgba(255, 252, 236, 1)');
  g.addColorStop(0.35, 'rgba(232, 240, 198, 0.78)');
  g.addColorStop(0.7, 'rgba(176, 206, 152, 0.25)');
  g.addColorStop(1, 'rgba(176, 206, 152, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMotePool(
  parent: THREE.Group,
  texture: THREE.Texture,
  count: number,
  color: string
): MoteParticle[] {
  const list: MoteParticle[] = [];
  for (let i = 0; i < count; i++) {
    const material = new THREE.SpriteMaterial({
      map: texture,
      color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.visible = false;
    sprite.renderOrder = 6;
    parent.add(sprite);
    list.push({
      sprite,
      material,
      age: 99,
      life: 1,
      base: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      swayPhase: i * 1.7,
      swayAmp: 0.025,
      size: 0.036,
    });
  }
  return list;
}

/**
 * Tactile 3D plant animator:
 * - Calm ambient breeze sway on all 3 plants (Oskar, Liana, Nassim)
 * - Subtle hover perk-up & micro-shiver when pointed at
 * - Bespoke damped harmonic leaf-rustle + sunlit pollen / mist motes on click
 */
export function createPlantAnimator(plants: IndoorPlantRigHandles) {
  const moteTexture = createMoteTexture();

  const states: Record<PlantId, PlantBurstState> = {
    'plant-ficus': {
      elapsed: 0,
      duration: 1.95,
      active: false,
      hoverBlend: 0,
      seed: 1,
      motes: makeMotePool(plants.floorPlant, moteTexture, 8, '#F6E8BE'),
    },
    'plant-pothos': {
      elapsed: 0,
      duration: 1.85,
      active: false,
      hoverBlend: 0,
      seed: 2,
      motes: makeMotePool(plants.shelfPlant, moteTexture, 7, '#DDECC0'),
    },
    'plant-eucalyptus': {
      elapsed: 0,
      duration: 1.75,
      active: false,
      hoverBlend: 0,
      seed: 3,
      motes: makeMotePool(plants.sillVase, moteTexture, 7, '#DAEBE2'),
    },
  };

  let hoveredPlant: PlantId | null = null;

  function spawnMotes(id: PlantId, reducedMotion: boolean) {
    if (reducedMotion) return;
    const state = states[id];
    state.seed = (state.seed + 1) % 97;
    state.motes.forEach((m, idx) => {
      const ang = ((idx + 0.35 * state.seed) / state.motes.length) * Math.PI * 2;
      m.age = -idx * 0.055;
      m.life = 1.1 + (idx % 3) * 0.24;
      m.swayPhase = ang + idx * 0.9;
      if (id === 'plant-ficus') {
        const r = 0.08 + (idx % 4) * 0.045;
        m.base.set(Math.cos(ang) * r, 0.44 + (idx % 4) * 0.11, Math.sin(ang) * r);
        m.vel.set(Math.cos(ang) * 0.075, 0.18 + (idx % 3) * 0.05, Math.sin(ang) * 0.075);
        m.swayAmp = 0.032;
        m.size = 0.044 + (idx % 3) * 0.012;
      } else if (id === 'plant-pothos') {
        const r = 0.05 + (idx % 3) * 0.035;
        m.base.set(Math.cos(ang) * r, 0.06 - (idx % 4) * 0.09, -0.09 + Math.sin(ang) * 0.03);
        m.vel.set(Math.cos(ang) * 0.045, 0.07 - (idx % 2) * 0.09, -0.04);
        m.swayAmp = 0.022;
        m.size = 0.032 + (idx % 2) * 0.01;
      } else {
        const r = 0.03 + (idx % 3) * 0.025;
        m.base.set(Math.cos(ang) * r, 0.2 + (idx % 3) * 0.045, Math.sin(ang) * r);
        m.vel.set(Math.cos(ang) * 0.05, 0.16 + (idx % 3) * 0.04, Math.sin(ang) * 0.045);
        m.swayAmp = 0.024;
        m.size = 0.03 + (idx % 2) * 0.009;
      }
      m.sprite.visible = false;
      m.material.opacity = 0;
    });
  }

  function updateMotes(motes: MoteParticle[], dt: number, t: number, reducedMotion: boolean): boolean {
    let anyAlive = false;
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (reducedMotion) {
        m.age = 99;
        m.sprite.visible = false;
        continue;
      }
      if (m.age >= m.life) {
        m.sprite.visible = false;
        continue;
      }
      m.age += dt;
      if (m.age < 0) {
        anyAlive = true;
        m.sprite.visible = false;
        continue;
      }
      if (m.age >= m.life) {
        m.sprite.visible = false;
        continue;
      }
      anyAlive = true;
      const u = m.age / m.life;
      const easeOut = 1 - Math.pow(1 - u, 2);
      const fadeIn = Math.min(1, u * 4.5);
      const fadeOut = Math.max(0, 1 - Math.pow(u, 1.8));
      m.sprite.visible = true;
      m.sprite.position.set(
        m.base.x + m.vel.x * easeOut + Math.sin(t * 2.8 + m.swayPhase) * m.swayAmp * u,
        m.base.y + m.vel.y * easeOut,
        m.base.z + m.vel.z * easeOut + Math.cos(t * 2.4 + m.swayPhase) * m.swayAmp * 0.65 * u
      );
      const pulse = m.size * (0.65 + 0.55 * Math.sin(u * Math.PI));
      m.sprite.scale.set(pulse, pulse, 1);
      m.material.opacity = 0.78 * fadeIn * fadeOut;
    }
    return anyAlive;
  }

  function trigger(id: PlantId, reducedMotion = false) {
    const state = states[id];
    state.elapsed = 0;
    state.active = !reducedMotion;
    spawnMotes(id, reducedMotion);
  }

  function setHover(id: PlantId | null) {
    hoveredPlant = id;
  }

  let anyBurstOrMote = false;

  function update(
    dt: number,
    t: number,
    reducedMotion: boolean,
    wallNearVisible: boolean,
    wallFarVisible: boolean
  ) {
    const stepDt = Math.min(0.08, Math.max(0.001, dt));
    let animatingNow = false;

    // Update hover blend and burst timers for each plant
    (Object.keys(states) as PlantId[]).forEach((id) => {
      const s = states[id];
      const goalHover = hoveredPlant === id && !reducedMotion ? 1 : 0;
      const hoverDiff = goalHover - s.hoverBlend;
      if (Math.abs(hoverDiff) > 0.002) {
        s.hoverBlend += hoverDiff * Math.min(1, stepDt * 9);
        animatingNow = true;
      } else {
        s.hoverBlend = goalHover;
      }

      if (s.active) {
        if (reducedMotion) {
          s.active = false;
        } else {
          s.elapsed += stepDt;
          if (s.elapsed >= s.duration) {
            s.active = false;
            s.elapsed = s.duration;
          } else {
            animatingNow = true;
          }
        }
      }

      if (updateMotes(s.motes, stepDt, t, reducedMotion)) {
        animatingNow = true;
      }
    });

    // 1. OSKAR — Floor Ficus (multi-axis spring rustle + cascading leaf tiers)
    {
      const s = states['plant-ficus'];
      if (reducedMotion) {
        plants.floorFoliage.rotation.set(0, 0, 0);
        plants.floorFoliage.scale.set(1, 1, 1);
        plants.floorLeafTiers.forEach((tier) => tier.rotation.set(0, 0, 0));
      } else {
        const idleZ = Math.sin(t * 0.48) * 0.014;
        const hoverFlutter = s.hoverBlend * Math.sin(t * 4.4) * 0.018;
        let burstZ = 0;
        let burstX = 0;
        let burstY = 0;
        let scaleY = 1 + s.hoverBlend * 0.022;
        let scaleXZ = 1 + s.hoverBlend * 0.01;

        if (s.active) {
          const u = s.elapsed / s.duration;
          const decay = Math.exp(-3.1 * u);
          burstZ = Math.sin(u * Math.PI * 5.2) * 0.095 * decay;
          burstX = Math.sin(u * Math.PI * 4.1 + 0.5) * 0.068 * decay;
          burstY = Math.sin(u * Math.PI * 3.0) * 0.13 * decay;
          // Subtle organic squash-then-stretch perk-up as Oskar shakes out his leaves
          const stretch = Math.sin(u * Math.PI * 2.5) * 0.055 * Math.exp(-3.6 * u);
          scaleY += stretch;
          scaleXZ -= stretch * 0.32;
        }

        plants.floorFoliage.rotation.set(
          burstX + s.hoverBlend * 0.018,
          burstY,
          idleZ + hoverFlutter + burstZ
        );
        plants.floorFoliage.scale.set(scaleXZ, scaleY, scaleXZ);

        // Staggered canopy ripple from lower leaves (idx 0) up to tender crown shoot (idx 3)
        plants.floorLeafTiers.forEach((tier, idx) => {
          if (s.active) {
            const u = s.elapsed / s.duration;
            const lag = idx * 0.065;
            const localU = Math.max(0, u - lag);
            const tierDecay = Math.exp(-3.4 * localU);
            const amp = 0.036 + idx * 0.014;
            tier.rotation.z = Math.sin(localU * Math.PI * 6.4) * amp * tierDecay;
            tier.rotation.x = Math.cos(localU * Math.PI * 5.2) * amp * 0.72 * tierDecay;
          } else if (s.hoverBlend > 0.01) {
            tier.rotation.z = Math.sin(t * 5.0 + idx * 0.8) * 0.012 * s.hoverBlend;
            tier.rotation.x = 0;
          } else {
            tier.rotation.set(0, 0, 0);
          }
        });
      }
    }

    // 2. LIANA — Trailing Shelf Pothos (curtain-like vine pendulum & cascading heart-leaf ripple)
    {
      const s = states['plant-pothos'];
      if (reducedMotion || !wallNearVisible) {
        plants.shelfVinesGroup.rotation.set(0, 0, 0);
        plants.shelfVinesGroup.scale.set(1, 1, 1);
        plants.shelfLeafTiers.forEach((tier) => tier.rotation.set(0, 0, 0));
      } else {
        const idleZ = Math.sin(t * 0.42 + 1.1) * 0.011;
        const hoverSway = s.hoverBlend * Math.sin(t * 4.8) * 0.024;
        let burstZ = 0;
        let burstX = 0;
        let burstY = 0;
        let scale = 1 + s.hoverBlend * 0.025;

        if (s.active) {
          const u = s.elapsed / s.duration;
          const decay = Math.exp(-2.8 * u);
          burstZ = Math.sin(u * Math.PI * 5.6) * 0.145 * decay;
          burstX = Math.sin(u * Math.PI * 4.2 + 0.4) * 0.12 * decay;
          burstY = Math.sin(u * Math.PI * 3.1) * 0.08 * decay;
          scale += Math.sin(u * Math.PI * 2.2) * 0.042 * Math.exp(-3.5 * u);
        }

        plants.shelfVinesGroup.rotation.set(burstX, burstY, idleZ + hoverSway + burstZ);
        plants.shelfVinesGroup.scale.setScalar(scale);

        plants.shelfLeafTiers.forEach((tier, idx) => {
          if (s.active) {
            const u = s.elapsed / s.duration;
            const localU = Math.max(0, u - idx * 0.055);
            const tierDecay = Math.exp(-3.1 * localU);
            tier.rotation.z = Math.sin(localU * Math.PI * 6.8 + idx) * 0.065 * tierDecay;
            tier.rotation.x = Math.sin(localU * Math.PI * 5.2) * 0.048 * tierDecay;
          } else {
            tier.rotation.set(0, 0, 0);
          }
        });
      }
    }

    // 3. NASSIM — Window Sill Eucalyptus (crisp window-draft sprig flutter while vase stays grounded)
    {
      const s = states['plant-eucalyptus'];
      if (reducedMotion || !wallFarVisible) {
        plants.sillSprigsGroup.rotation.set(0, 0, 0);
        plants.sillSprigsGroup.scale.set(1, 1, 1);
      } else {
        const idleZ = Math.sin(t * 0.62 + 2.3) * 0.022;
        const idleX = Math.cos(t * 0.44 + 0.8) * 0.012;
        const hoverShimmer = s.hoverBlend * Math.sin(t * 6.4) * 0.036;
        let burstZ = 0;
        let burstX = 0;
        let burstY = 0;
        let scaleY = 1 + s.hoverBlend * 0.032;

        if (s.active) {
          const u = s.elapsed / s.duration;
          const decay = Math.exp(-3.0 * u);
          // Crisp, breezy double-flutter as if a fresh Frankfurt breeze slipped through the sash
          burstZ = (Math.sin(u * Math.PI * 7.4) * 0.18 + Math.sin(u * Math.PI * 13.0) * 0.045) * decay;
          burstX = Math.sin(u * Math.PI * 5.6 + 0.6) * 0.135 * decay;
          burstY = Math.sin(u * Math.PI * 4.4) * 0.16 * decay;
          scaleY += Math.sin(u * Math.PI * 3.0) * 0.05 * Math.exp(-3.5 * u);
        }

        plants.sillSprigsGroup.rotation.set(
          idleX + burstX,
          burstY,
          idleZ + hoverShimmer + burstZ
        );
        plants.sillSprigsGroup.scale.set(1, scaleY, 1);
      }
    }

    anyBurstOrMote = animatingNow;
  }

  function dispose() {
    (Object.keys(states) as PlantId[]).forEach((id) => {
      states[id].motes.forEach((m) => {
        m.sprite.removeFromParent();
        m.material.dispose();
      });
    });
    moteTexture.dispose();
  }

  return {
    trigger,
    setHover,
    update,
    get animating() {
      return anyBurstOrMote;
    },
    dispose,
  };
}
