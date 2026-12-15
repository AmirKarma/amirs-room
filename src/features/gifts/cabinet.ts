import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const width = 1.90;
const height = 2.72;
const depth = .62;
const front = depth / 2;
const jamb = .077;
const shelves = [2.00, 1.26, .49];

export const CABINET_CENTER = 1.37;
export const CABINET_VIEW = { width: 2.33, height: 2.76 };
export const CABINET_GIFTS_PER_PAGE = 8;

export function cabinetShelfPoint(index: number) {
  const x = [0, .56, -.56, 0, .56, -.56, 0, .56][index];
  const y = shelves[index < 2 ? 0 : index < 5 ? 1 : 2];
  return new THREE.Vector3(x, y, .14);
}

function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function createGiftCabinet() {
  const root = new THREE.Group();
  root.name = 'Little Things from You';
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const textures: THREE.Texture[] = [];

  function paintedTexture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d')!);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    return texture;
  }

  function grain(seed: number, vertical: boolean, back = false) {
    return paintedTexture(512, 512, ctx => {
      const random = randomSequence(seed);
      const color = ctx.createLinearGradient(0, 0, 512, 0);
      color.addColorStop(0, back ? '#564739' : '#73604f');
      color.addColorStop(.38, back ? '#7a6451' : '#846d57');
      color.addColorStop(1, back ? '#594a3a' : '#6c5847');
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 512, 512);
      ctx.save();
      if (vertical) { ctx.translate(512, 0); ctx.rotate(Math.PI / 2); }
      for (let i = 0; i < 225; i++) {
        const y = random() * 512;
        const bend = 5 + random() * 15;
        const start = random() * 175 - 85;
        ctx.strokeStyle = random() > .33 ? '#30251d' : '#d0b38b';
        ctx.globalAlpha = .025 + random() * .14;
        ctx.lineWidth = .4 + random() * 1.15;
        ctx.beginPath();
        ctx.moveTo(start, y);
        ctx.bezierCurveTo(155, y + bend, 256, y - bend * .62, 350 + random() * 215, y + bend * .42);
        ctx.stroke();
      }
      ctx.restore();
      if (back) {
        for (const y of [0, 156, 309, 467]) {
          const shadow = ctx.createLinearGradient(0, y, 0, y + 42);
          shadow.addColorStop(0, '#241c1780');
          shadow.addColorStop(1, '#241c1700');
          ctx.fillStyle = shadow;
          ctx.fillRect(0, y, 512, 42);
        }
      }
    });
  }

  function finish(color: string, roughness: number, map?: THREE.Texture, metalness = 0) {
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(map ? { map } : {}) });
    materials.push(material);
    return material;
  }

  const timber = finish('#f3e5d4', .87, grain(49, false));
  const frame = finish('#e1cfbe', .87, grain(927, true));
  const panel = finish('#fff3e3', .92, grain(350, true));
  const panelRight = finish('#f4e7da', .91, grain(530, true));
  const backing = grain(880, true, true);
  const shadedBack = finish('#e6d6c6', .96, backing);
  shadedBack.emissive.set('#d7ba91');
  shadedBack.emissiveMap = backing;
  shadedBack.emissiveIntensity = 0;
  const reveal = finish('#45362d', .94);
  const brass = finish('#a78b59', .55, undefined, .58);
  const darkBrass = finish('#69583d', .68, undefined, .48);
  const paperEdge = finish('#d5c09f', .98);

  function mesh<T extends THREE.Material>(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: T,
    at: [number, number, number], shadow = true) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(...at);
    object.castShadow = shadow;
    object.receiveShadow = shadow;
    parent.add(object);
    return object;
  }

  function part(parent: THREE.Object3D, size: [number, number, number], at: [number, number, number],
    material: THREE.Material, edge = .009) {
    const geometry = new RoundedBoxGeometry(...size, 2, edge);
    geometries.push(geometry);
    return mesh(parent, geometry, material, at);
  }

  part(root, [width - .02, height - .21, .075], [0, 1.37, -.27], shadedBack);
  part(root, [width + .038, .073, depth + .034], [0, height - .037, 0], timber, .015);
  part(root, [width - .015, .034, depth + .005], [0, height - .088, 0], frame, .007);
  part(root, [width - .08, .14, depth - .025], [0, .19, -.01], frame);
  for (const side of [-1, 1]) {
    part(root, [.070, 2.46, depth - .02], [side * (width / 2 - .036), 1.36, 0], frame);
    part(root, [jamb, 2.46, .06], [side * (width / 2 - jamb / 2), 1.36, front - .006], frame);
    for (const z of [-.22, .21]) part(root, [.115, .15, .12], [side * (width / 2 - .133), .075, z], frame, .012);
  }
  for (const y of shelves) {
    part(root, [width - .148, .051, .53], [0, y - .0255, .012], timber, .008);
    part(root, [width - .165, .014, .012], [0, y - .032, .277], frame, .004);
  }
  part(root, [width - .20, .22, .51], [0, .33, .004], reveal);
  part(root, [width - .20, .20, .04], [0, .324, .286], timber);
  part(root, [width - .20, .064, .14], [0, 2.54, .23], frame);

  const pull = new THREE.TorusGeometry(.026, .0046, 8, 24);
  const pin = new THREE.CylinderGeometry(.0105, .0105, .076, 10);
  const screw = new THREE.SphereGeometry(.005, 8, 5);
  geometries.push(pull, pin, screw);
  const doorWidth = width / 2 - jamb - .012;
  const doors = [-1, 1].map(side => {
    const hinge = new THREE.Group();
    hinge.position.set(side * (width / 2 - jamb), 0, front + .008);
    root.add(hinge);
    const center = -side * doorWidth / 2;
    part(hinge, [doorWidth, 2.374, .052], [center, 1.35, .005], frame, .012);
    const mainPanel = side < 0 ? panel : panelRight;
    for (const [y, h] of [[1.67, 1.52], [.535, .54]]) {
      part(hinge, [doorWidth - .155, h, .021], [center, y, .031], reveal, .012);
      part(hinge, [doorWidth - .187, h - .036, .019], [center, y, .039], mainPanel, .010);
    }

    for (const [y, h] of [[1.67, 1.52], [.535, .54]]) {
      part(hinge, [doorWidth - .120, h, .017], [center, y, -.022], reveal, .008);
      part(hinge, [doorWidth - .152, h - .034, .013], [center, y, -.029], mainPanel, .007);
    }

    const handleX = -side * (doorWidth - .083);
    const escutcheon = part(hinge, [.045, .117, .013], [handleX, 1.355, .042], darkBrass);
    const ring = mesh(hinge, pull, brass, [handleX, 1.345, .064]);
    ring.rotation.x = -.13;
    for (const y of [1.398, 1.312]) mesh(hinge, screw, brass, [handleX, y, escutcheon.position.z + .009], false);
    for (const y of [.40, 2.30]) {
      part(hinge, [.038, .069, .012], [-side * .023, y, .034], darkBrass, .004);
      mesh(hinge, pin, brass, [-side * .002, y, .04]);
      mesh(hinge, screw, brass, [-side * .027, y - .022, .042], false);
      part(hinge, [.047, .057, .010], [-side * .025, y, -.030], darkBrass, .004);
      mesh(hinge, screw, brass, [-side * .029, y, -.037], false);
    }
    return hinge;
  });

  function paperTexture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
    return paintedTexture(w, h, ctx => {
      const random = randomSequence(81);
      ctx.fillStyle = '#efe3cb';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6200; i++) {
        ctx.fillStyle = random() < .55 ? '#664e3121' : '#ffffff73';
        ctx.fillRect(random() * w, random() * h, .3 + random() * 1.2, .5);
      }
      paint(ctx);
    });
  }
  const envelopeX = -.54;
  const envelopeY = shelves[0];
  const envelope = new THREE.Group();
  envelope.position.set(envelopeX, envelopeY + .007, .057);
  envelope.rotation.set(-.19, -.055, -.065);
  root.add(envelope);
  // Envelope rear pocket wall (z: -0.014 .. -0.006), leaving a physical slot for the letter sheet at z = -0.001
  part(envelope, [.47, .308, .008], [0, .164, -.010], paperEdge, .003);
  // Subtle interior pocket lining visible once the flap opens
  const innerLiningGeo = new THREE.PlaneGeometry(.446, .286);
  geometries.push(innerLiningGeo);
  mesh(envelope, innerLiningGeo, finish('#d8c19e', .98), [0, .164, -.005], false);
  const envelopeFace = paperTexture(448, 288, ctx => {
    ctx.strokeStyle = '#a48a6f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, 276); ctx.lineTo(217, 115); ctx.lineTo(438, 275);
    ctx.stroke();
    ctx.fillStyle = '#695144';
    ctx.textAlign = 'center';
    ctx.font = '32px "Bradley Hand", "Segoe Print", cursive';
    ctx.fillText('For you', 224, 242);
  });
  const faceGeometry = new THREE.PlaneGeometry(.454, .292);
  geometries.push(faceGeometry);
  const face = mesh(envelope, faceGeometry, finish('#fff9ec', .96, envelopeFace), [0, .164, .004], false);
  face.userData.hotspot = 'gift-letter';

  // Letter sheet tucked physically INSIDE the envelope pocket (between back z=-0.005 and front z=+0.004)
  const letterTexture = paperTexture(384, 256, ctx => {
    ctx.fillStyle = '#5a4636';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('Little Things from You', 34, 54);
    ctx.strokeStyle = '#9a846888';
    ctx.lineWidth = 2;
    for (let line = 0; line < 5; line++) {
      const y = 92 + line * 28;
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(line === 4 ? 235 : 342, y);
      ctx.stroke();
    }
  });
  const lift = new THREE.Group();
  lift.position.set(0, .154, -.001);
  envelope.add(lift);
  const letterSheetGeo = new THREE.BoxGeometry(.396, .248, .0035);
  geometries.push(letterSheetGeo);
  const letterSheet = mesh(lift, letterSheetGeo, finish('#faf2e1', .96, letterTexture), [0, 0, 0], false);
  letterSheet.userData.hotspot = 'gift-letter';

  // Top flap hinged flush at the top edge of the envelope pocket (z = +0.005)
  const flap = new THREE.Group();
  flap.position.set(0, .310, .005);
  envelope.add(flap);
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-.227, 0); flapShape.lineTo(.227, 0); flapShape.lineTo(.025, -.138);
  flapShape.quadraticCurveTo(0, -.155, -.025, -.138); flapShape.closePath();
  const flapGeometry = new THREE.ShapeGeometry(flapShape);
  geometries.push(flapGeometry);
  const flapMaterial = finish('#ddc7a6', .98);
  flapMaterial.side = THREE.DoubleSide;
  mesh(flap, flapGeometry, flapMaterial, [0, 0, 0], false).userData.hotspot = 'gift-letter';
  const sealGeometry = new THREE.CylinderGeometry(.035, .039, .01, 15);
  const sealRing = new THREE.TorusGeometry(.022, .0016, 6, 20);
  geometries.push(sealGeometry, sealRing);
  const sealMesh = mesh(flap, sealGeometry, finish('#874b40', .77), [0, -.128, .006], false);
  sealMesh.rotation.x = Math.PI / 2;
  sealMesh.userData.hotspot = 'gift-letter';
  mesh(flap, sealRing, finish('#b67761', .81), [0, -.128, .012], false);

  const waitingCard = new THREE.Group();
  waitingCard.position.set(.41, envelopeY, .024);
  waitingCard.rotation.set(-.19, .08, .035);
  root.add(waitingCard);
  const cardTexture = paperTexture(448, 336, ctx => {
    ctx.strokeStyle = '#9b8e66'; ctx.lineWidth = 1.4;
    ctx.strokeRect(17, 18, 414, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#51483b';
    ctx.font = '42px "Bradley Hand", "Segoe Print", cursive';
    ctx.fillText('Waiting for its', 224, 134);
    ctx.fillText('first little memory.', 224, 190);
    ctx.strokeStyle = '#97805f';
    ctx.beginPath(); ctx.moveTo(191, 233); ctx.quadraticCurveTo(224, 238, 257, 230); ctx.stroke();
  });
  part(waitingCard, [.52, .382, .017], [0, .193, -.011], paperEdge, .005);
  const cardGeometry = new THREE.PlaneGeometry(.505, .367);
  geometries.push(cardGeometry);
  const cardFaceMat = finish('#fff9ed', .96, cardTexture);
  mesh(waitingCard, cardGeometry, cardFaceMat, [0, .193, 0], false);

  const contactTexture = paintedTexture(96, 96, ctx => {
    const shade = ctx.createRadialGradient(48, 48, 4, 48, 48, 48);
    shade.addColorStop(0, '#170f0b93');
    shade.addColorStop(.55, '#170f0b65');
    shade.addColorStop(1, '#170f0b00');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, 96, 96);
  });
  const contactMaterial = new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false });
  materials.push(contactMaterial);
  const shadowGeometry = new THREE.PlaneGeometry(.69, .31);
  geometries.push(shadowGeometry);
  mesh(root, shadowGeometry, contactMaterial, [envelopeX, envelopeY + .002, .046], false).rotation.x = -Math.PI / 2;
  const cardShadow = mesh(root, shadowGeometry, contactMaterial, [.41, envelopeY + .002, .025], false);
  cardShadow.rotation.x = -Math.PI / 2;
  const floorShadow = mesh(root, shadowGeometry, contactMaterial, [0, .004, .005], false);
  floorShadow.scale.set(3.3, 2.35, 1);
  floorShadow.rotation.x = -Math.PI / 2;

  const shelfObjects = new THREE.Group();
  root.add(shelfObjects);
  const world = new THREE.Vector3();
  return {
    root,
    shelfObjects,
    envelopePoint: new THREE.Vector3(envelopeX, envelopeY + .164, .075),
    worldAt(local: THREE.Vector3) { return root.localToWorld(world.copy(local)).clone(); },
    setOpen(amount: number) {
      // Swing both doors wide open without clipping the floor lamp on the right
      doors[0].rotation.y = -1.68 * amount;
      doors[1].rotation.y = 1.48 * amount;
      shadedBack.emissiveIntensity = .82 * amount;
      // Warm interior shelf-light bounce on the card and letter so text is effortlessly readable even at midnight
      cardFaceMat.emissive.set('#f5dfb8');
      cardFaceMat.emissiveIntensity = .32 * amount;
      letterSheet.material.emissive.set('#f5dfb8');
      letterSheet.material.emissiveIntensity = .34 * amount;
    },
    setLetter(amount: number, highlighted: boolean) {
      const flapOpen = THREE.MathUtils.smoothstep(amount, 0, .55);
      const liftAmount = THREE.MathUtils.smoothstep(amount, .32, 1);
      envelope.position.y = envelopeY + .007 + .018 * amount;
      // Swing flap forward -> up -> all the way over (-3.32 rad = -190deg) so it rests cleanly BEHIND the open pocket
      flap.rotation.x = -3.32 * flapOpen;
      // Slide handwritten letter cleanly upward out of the pocket in front of the opened flap
      lift.position.y = .154 + .235 * liftAmount;
      lift.position.z = -.001 + .007 * liftAmount;
      face.material.emissive.set(highlighted ? '#c8a66e' : '#f5dfb8');
      face.material.emissiveIntensity = highlighted ? .46 : .28;
    },
    setWaiting(visible: boolean) { waitingCard.visible = cardShadow.visible = visible; },
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      textures.forEach(texture => texture.dispose());
    },
  };
}
