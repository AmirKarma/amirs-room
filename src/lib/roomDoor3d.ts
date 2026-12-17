import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Handcrafted Frankfurt Altbau Room Door (Kassettentür) with diegetic Guestbook cues:
 * - Heritage deep olive-sage paneled door leaf inside crisp ivory Altbau trim
 * - Sculpted brass lever handle, keyhole escutcheon, hinges & engraved "GUESTBOOK" plaque
 * - Warm glowing entrance light above the door + golden hallway light spill under the threshold
 * - Taped cream Guestbook card & colorful visitor notes on the upper panel
 * - Woven coir doormat with a crimson-wax-sealed envelope peeking out from under the door
 * - Smooth hover animation: handle dips, door swings slightly ajar, hallway glow blooms
 */

function createPinnedNotesTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Main warm cream Guestbook postcard taped slightly tilted
  ctx.save();
  ctx.translate(128, 122);
  ctx.rotate(-0.045);

  ctx.shadowColor = 'rgba(18, 14, 10, 0.32)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#F7EFE0';
  ctx.fillRect(-86, -64, 172, 124);
  ctx.shadowColor = 'transparent';

  // Subtle postcard inner frame
  ctx.strokeStyle = 'rgba(128, 104, 82, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-78, -56, 156, 108);

  // Little terracotta postage stamp in top-right corner
  ctx.fillStyle = '#A8553D';
  ctx.fillRect(46, -48, 24, 28);
  ctx.strokeStyle = '#F7EFE0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(49, -45, 18, 22);

  // Warm readable title & handwritten lines
  ctx.fillStyle = '#332820';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText('Guestbook', -66, -24);

  ctx.fillStyle = '#7D5C46';
  ctx.font = '500 11px ui-monospace, monospace';
  ctx.fillText('LEAVE A NOTE', -66, -6);

  ctx.strokeStyle = 'rgba(66, 52, 40, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-66, 14);
  ctx.lineTo(52, 14);
  ctx.moveTo(-66, 28);
  ctx.lineTo(38, 28);
  ctx.moveTo(-66, 42);
  ctx.lineTo(12, 42);
  ctx.stroke();

  // Translucent masking tape strip holding top of postcard
  ctx.fillStyle = 'rgba(232, 214, 178, 0.85)';
  ctx.fillRect(-26, -73, 52, 16);
  ctx.restore();

  // Small ochre visitor sticky note tucked bottom-left
  ctx.save();
  ctx.translate(64, 196);
  ctx.rotate(0.09);
  ctx.shadowColor = 'rgba(16, 12, 8, 0.28)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#F0D49B';
  ctx.fillRect(-36, -28, 72, 56);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(72, 54, 34, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, -8);
  ctx.lineTo(22, -8);
  ctx.moveTo(-24, 6);
  ctx.lineTo(14, 6);
  ctx.stroke();
  ctx.fillStyle = '#B84A39';
  ctx.beginPath();
  ctx.arc(0, -20, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Small sage-cream visitor note tucked bottom-right
  ctx.save();
  ctx.translate(184, 198);
  ctx.rotate(-0.08);
  ctx.shadowColor = 'rgba(16, 12, 8, 0.28)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#DCE5D3';
  ctx.fillRect(-34, -26, 68, 52);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(46, 62, 44, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -6);
  ctx.lineTo(20, -6);
  ctx.moveTo(-22, 8);
  ctx.lineTo(10, 8);
  ctx.stroke();
  ctx.fillStyle = '#C99546';
  ctx.beginPath();
  ctx.arc(0, -18, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBrassPlaqueTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 96;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#DFBA73');
  g.addColorStop(0.5, '#C89B50');
  g.addColorStop(1, '#A67A36');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(66, 44, 18, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Corner brass screws
  ctx.fillStyle = '#6E4C20';
  for (const [sx, sy] of [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#2B1D0E';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 26px Georgia, serif';
  ctx.fillText('Guestbook', w / 2, h * 0.43);

  ctx.fillStyle = '#4A3318';
  ctx.font = '600 12px ui-monospace, monospace';
  ctx.fillText('3. OG · AMIR', w / 2, h * 0.74);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createDoormatTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Deep warm natural jute-walnut woven coir base (distinct against honey oak floorboards!)
  ctx.fillStyle = '#7E5A3E';
  ctx.fillRect(0, 0, w, h);

  // Coir weave grain
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(42, 24, 12, 0.2)' : 'rgba(232, 198, 156, 0.14)';
    ctx.fillRect(0, y, w, 1.5);
  }
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(48, 28, 14, 0.14)' : 'rgba(244, 212, 172, 0.1)';
    ctx.fillRect(x, 0, 2, h);
  }

  // Crisp terracotta & cream woven border frame
  ctx.strokeStyle = '#9E4B35';
  ctx.lineWidth = 10;
  ctx.strokeRect(11, 11, w - 22, h - 22);
  ctx.strokeStyle = 'rgba(246, 236, 218, 0.62)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(21, 21, w - 42, h - 42);

  // Subtle welcoming script facing into the room
  ctx.fillStyle = '#F5E8D2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText('HALLO', w / 2, h / 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHallwayGlowTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Soft warm amber light cone spilling outward from left edge (x = 0) into the room (+X)
  const g = ctx.createRadialGradient(8, h / 2, 4, 26, h / 2, w * 0.92);
  g.addColorStop(0, 'rgba(255, 224, 152, 0.95)');
  g.addColorStop(0.28, 'rgba(248, 194, 108, 0.52)');
  g.addColorStop(0.62, 'rgba(235, 168, 86, 0.18)');
  g.addColorStop(1, 'rgba(235, 168, 86, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRoomDoor3d(
  rx: (x: number) => number,
  rz: (z: number) => number,
  mTrim: THREE.Material,
  mBrass: THREE.Material
) {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const group = new THREE.Group();

  // Door placement on left wall: x = 0, z in [5.14 .. 6.12], height 0 .. 2.42
  const zMin = 5.14;
  const zMax = 6.12;
  const zMid = (zMin + zMax) * 0.5; // 5.63
  const frameW = zMax - zMin; // 0.98
  const leafZMin = 5.21;
  const leafZMax = 6.05;
  const leafW = leafZMax - leafZMin; // 0.84
  const leafH = 2.31;

  // --- Shared Materials ---
  const mDoorPaint = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3D5346', // Heritage Frankfurt Altbau deep olive-sage — crisp contrast against warm beige plaster!
      roughness: 0.64,
      metalness: 0.04,
    })
  );
  const mDoorMolding = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#304439',
      roughness: 0.68,
      metalness: 0.04,
    })
  );
  const mDoorPanelInset = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#465F50',
      roughness: 0.6,
      metalness: 0.04,
    })
  );
  const mHallwayBack = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFDC9C',
      emissive: '#F5B55E',
      emissiveIntensity: 0.85,
      roughness: 0.9,
    })
  );
  const mEnvelope = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F7EFE1',
      roughness: 0.78,
    })
  );
  const mWaxSeal = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#A9382B',
      roughness: 0.36,
      metalness: 0.08,
    })
  );
  const mLampShade = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF2D6',
      emissive: '#FFC978',
      emissiveIntensity: 0.95,
      roughness: 0.42,
    })
  );

  const notesTex = createPinnedNotesTexture();
  const plaqueTex = createBrassPlaqueTexture();
  const matTex = createDoormatTexture();
  const glowTex = createHallwayGlowTexture();
  textures.push(notesTex, plaqueTex, matTex, glowTex);

  const mNotes = trackMat(
    new THREE.MeshStandardMaterial({
      map: notesTex,
      transparent: true,
      roughness: 0.82,
      alphaTest: 0.05,
    })
  );
  const mPlaque = trackMat(
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      roughness: 0.34,
      metalness: 0.62,
    })
  );
  const mDoormat = trackMat(
    new THREE.MeshStandardMaterial({
      map: matTex,
      roughness: 0.96,
    })
  );
  const mFloorGlow = trackMat(
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: '#FFD796',
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // =========================================================================
  // 1. PROFILE ARCHITRAVE FRAME + WARM HALLWAY BACKING (visible when ajar!)
  // =========================================================================
  // Warm illuminated hallway reveal directly behind the door leaf
  const hallwayBackdrop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(leafW - 0.02, leafH - 0.01)),
    mHallwayBack
  );
  hallwayBackdrop.rotation.y = Math.PI / 2;
  hallwayBackdrop.position.set(rx(0.008), 0.02 + leafH * 0.5, rz(zMid));
  group.add(hallwayBackdrop);

  // Left, right & top profiled Altbau door architrave jambs
  const jambL = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.09, 2.43, 0.085, 2, 0.01)), mTrim);
  jambL.position.set(rx(0.015), 1.215, rz(zMin + 0.038));
  jambL.castShadow = jambL.receiveShadow = true;

  const jambR = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.09, 2.43, 0.085, 2, 0.01)), mTrim);
  jambR.position.set(rx(0.015), 1.215, rz(zMax - 0.038));
  jambR.castShadow = jambR.receiveShadow = true;

  const headerTrim = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.11, 0.11, frameW + 0.08, 2, 0.012)), mTrim);
  headerTrim.position.set(rx(0.02), 2.39, rz(zMid));
  headerTrim.castShadow = headerTrim.receiveShadow = true;

  const crownLedge = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.145, 0.042, frameW + 0.14, 2, 0.008)), mTrim);
  crownLedge.position.set(rx(0.032), 2.455, rz(zMid));
  crownLedge.castShadow = crownLedge.receiveShadow = true;

  // Low oak/brass threshold strip
  const threshold = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.11, 0.018, leafW + 0.02, 2, 0.004)), mBrass);
  threshold.position.set(rx(0.035), 0.009, rz(zMid));
  group.add(jambL, jambR, headerTrim, crownLedge, threshold);

  // Warm miniature brass entrance light right above the door header!
  const lampBackplate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.022, 16)), mBrass);
  lampBackplate.rotation.z = Math.PI / 2;
  lampBackplate.position.set(rx(0.016), 2.61, rz(zMid));

  const lampArm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 10)), mBrass);
  lampArm.rotation.z = Math.PI / 2;
  lampArm.position.set(rx(0.075), 2.61, rz(zMid));

  const lampGlobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 16, 12)), mLampShade);
  lampGlobe.scale.set(1.0, 0.88, 1.0);
  lampGlobe.position.set(rx(0.135), 2.585, rz(zMid));

  const lampCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.058, 0.03, 16)), mBrass);
  lampCap.position.set(rx(0.135), 2.625, rz(zMid));
  group.add(lampBackplate, lampArm, lampGlobe, lampCap);

  // =========================================================================
  // 2. HINGED KASSETTENTÜR DOOR LEAF (pivots cleanly at hinge edge z = 6.05!)
  // =========================================================================
  const doorPivot = new THREE.Group();
  doorPivot.position.set(rx(0.045), 0.02, rz(leafZMax));
  group.add(doorPivot);

  // Local coordinates inside doorPivot:
  // x: thickness outward (+X into room), y: 0..leafH, z: 0 (hinge) -> -leafW (latch)
  const leafSlab = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.052, leafH, leafW, 2, 0.006)), mDoorPaint);
  leafSlab.position.set(0, leafH * 0.5, -leafW * 0.5);
  leafSlab.castShadow = leafSlab.receiveShadow = true;
  doorPivot.add(leafSlab);

  // Upper & lower recessed Altbau molding frames + raised center panels
  const addKassettePanel = (yCenter: number, panelH: number) => {
    const panelW = leafW - 0.22;
    const frameOuter = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.016, panelH + 0.045, panelW + 0.045, 2, 0.004)),
      mDoorMolding
    );
    frameOuter.position.set(0.024, yCenter, -leafW * 0.5);

    const innerPanel = new THREE.Mesh(
      trackGeo(new RoundedBoxGeometry(0.016, panelH, panelW, 2, 0.004)),
      mDoorPanelInset
    );
    innerPanel.position.set(0.03, yCenter, -leafW * 0.5);
    innerPanel.receiveShadow = true;
    doorPivot.add(frameOuter, innerPanel);
  };
  addKassettePanel(1.58, 0.96);
  addKassettePanel(0.56, 0.68);

  // Brass hinges along hinge edge (z ≈ 0)
  for (const hy of [0.42, 1.88]) {
    const hinge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.08, 10)), mBrass);
    hinge.position.set(0.028, hy, -0.008);
    doorPivot.add(hinge);
  }

  // Gleaming engraved brass "Guestbook · 3. OG" plaque at upper eye level
  const plaqueFrame = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.012, 0.115, 0.295, 2, 0.003)), mBrass);
  plaqueFrame.position.set(0.037, 1.92, -leafW * 0.5);
  const plaqueFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.285, 0.105)), mPlaque);
  plaqueFace.rotation.y = Math.PI / 2;
  plaqueFace.position.set(0.044, 1.92, -leafW * 0.5);
  doorPivot.add(plaqueFrame, plaqueFace);

  // Pinned cream Guestbook postcard & colorful visitor notes on the upper panel!
  const notesPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.46)), mNotes);
  notesPlane.rotation.y = Math.PI / 2;
  notesPlane.position.set(0.041, 1.48, -leafW * 0.5);
  doorPivot.add(notesPlane);

  // Sculpted brass keyhole escutcheon plate & articulated lever handle (dips on hover!)
  const escutcheon = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.012, 0.21, 0.048, 2, 0.004)), mBrass);
  escutcheon.position.set(0.029, 1.07, -leafW + 0.085);
  doorPivot.add(escutcheon);

  const handlePivot = new THREE.Group();
  handlePivot.position.set(0.036, 1.11, -leafW + 0.085);
  doorPivot.add(handlePivot);

  const handleStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.052, 12)), mBrass);
  handleStem.rotation.z = Math.PI / 2;
  handleStem.position.set(0.024, 0, 0);
  const handleLever = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.018, 0.022, 0.125, 2, 0.007)), mBrass);
  handleLever.position.set(0.052, 0, 0.052);
  handlePivot.add(handleStem, handleLever);

  // =========================================================================
  // 3. WARM HALLWAY LIGHT SPILL + COIR DOORMAT + WAX-SEALED LETTER UNDER DOOR
  // =========================================================================
  // Luminous warm crack along the bottom threshold of the door
  const thresholdGlowStrip = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(leafW - 0.02, 0.028)),
    mHallwayBack
  );
  thresholdGlowStrip.rotation.y = Math.PI / 2;
  thresholdGlowStrip.position.set(rx(0.048), 0.024, rz(zMid));
  group.add(thresholdGlowStrip);

  // Soft warm golden light cone spilling onto the floorboards & doormat
  const floorLightSpill = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 1.12)), mFloorGlow);
  floorLightSpill.rotation.x = -Math.PI / 2;
  floorLightSpill.position.set(rx(0.45), 0.023, rz(zMid));
  floorLightSpill.renderOrder = 3;
  group.add(floorLightSpill);

  // Woven coir welcome doormat sitting cleanly in front of the door (clear of bookcase at x = 0.52!)
  const doormat = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.4, 0.014, 0.74, 2, 0.004)), mDoormat);
  doormat.position.set(rx(0.28), 0.013, rz(zMid));
  doormat.receiveShadow = true;
  group.add(doormat);

  // Cream guestbook letter envelope with crimson wax seal peeking right out from underneath the door!
  const letterGroup = new THREE.Group();
  letterGroup.position.set(rx(0.185), 0.024, rz(zMid - 0.04));
  letterGroup.rotation.y = 0.16;
  const letterBody = new THREE.Mesh(trackGeo(new RoundedBoxGeometry(0.22, 0.006, 0.145, 2, 0.002)), mEnvelope);
  letterBody.castShadow = letterBody.receiveShadow = true;
  const letterFlapLine = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.004, 0.007, 0.135)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#D6C6AE', roughness: 0.9 }))
  );
  letterFlapLine.position.set(0.032, 0.001, 0);
  const waxSeal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.017, 0.019, 0.006, 14)), mWaxSeal);
  waxSeal.position.set(0.038, 0.005, 0);
  letterGroup.add(letterBody, letterFlapLine, waxSeal);
  group.add(letterGroup);

  // Invisible generous raycast hitbox covering door, sconce & doormat so clicking anywhere on the doorway opens it
  const hitMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 2.66, frameW + 0.12)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false }))
  );
  hitMesh.position.set(rx(0.14), 1.33, rz(zMid));
  group.add(hitMesh);

  let hoverBlend = 0;

  function update(dt: number, t: number, hovered: boolean, lampGlow: number, reducedMotion: boolean) {
    const goal = hovered ? 1 : 0;
    const step = reducedMotion ? 1 : Math.min(1, Math.max(0.001, dt) * 7.5);
    hoverBlend += (goal - hoverBlend) * step;
    if (Math.abs(goal - hoverBlend) < 0.002) hoverBlend = goal;

    // Gentle creak-ajar into the room (-Y rotation swings latch toward +X) & lever handle dip!
    doorPivot.rotation.y = -hoverBlend * 0.15;
    handlePivot.rotation.x = hoverBlend * 0.34;

    // Calm warm breathing light in the hallway + brighter glow when hovered or at twilight/midnight
    const nightBoost = 0.65 + lampGlow * 0.55;
    const pulse = reducedMotion ? 0 : Math.sin(t * 1.45) * 0.08;
    mHallwayBack.emissiveIntensity = (0.72 + hoverBlend * 0.65 + pulse) * nightBoost;
    mLampShade.emissiveIntensity = (0.85 + hoverBlend * 0.55 + pulse * 0.8) * nightBoost;
    mFloorGlow.opacity = THREE.MathUtils.clamp(
      (0.34 + hoverBlend * 0.34 + pulse * 0.65) * nightBoost,
      0.18,
      0.86
    );

    // Subtle lift of the peeking wax-sealed letter on hover
    letterGroup.position.x = rx(0.185 + hoverBlend * 0.025);
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return {
    group,
    update,
    get animating() {
      return hoverBlend > 0.002 && hoverBlend < 0.998;
    },
    dispose,
  };
}
