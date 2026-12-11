import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createWoodTexture } from '../../lib/textures3d';

const width = 2.10;
const height = 2.72;
const depth = .62;
const front = depth / 2;
const jamb = .094;

export const CABINET_CENTER = 1.37;
export const CABINET_VIEW = { width: 2.22, height: 2.83 };

export function cabinetShelfPoint(index: number) {
  const x = [-.61, 0, .61][index % 3];
  return new THREE.Vector3(x, [2.19, 1.69, 1.19, .69][Math.floor(index / 3)], .16);
}

export function createGiftCabinet() {
  const root = new THREE.Group();
  root.name = 'Little Things from You';

  const grain = createWoodTexture('#ac784d', '#754726');
  const trimGrain = createWoodTexture('#986744', '#633c28');
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const textures: THREE.Texture[] = [grain, trimGrain];
  function finish(color: string, roughness: number, map?: THREE.Texture, metalness = 0) {
    const material = new THREE.MeshStandardMaterial({ color, roughness, map, metalness });
    materials.push(material);
    return material;
  }
  const oak = finish('#eee0c5', .76, grain);
  const shadedOak = finish('#d5b38a', .86, grain);
  const walnut = finish('#bd977a', .82, trimGrain);
  const reveal = finish('#3c281c', .86);
  const brass = finish('#aa815b', .46, undefined, .52);
  const doorGrain = grain.clone();
  doorGrain.center.set(.5,.5);
  doorGrain.rotation = Math.PI / 2;
  textures.push(doorGrain);
  const doorOak = finish('#eee0c5', .76, doorGrain);
  const parchment = finish('#e4c097', .82);
  const filament = new THREE.MeshStandardMaterial({
    color: '#f5bf75', emissive: '#ffac50', emissiveIntensity: 0, roughness: .75,
  });
  materials.push(filament);

  function part(parent: THREE.Object3D, size: [number, number, number], at: [number, number, number],
    material: THREE.Material, edge = .012) {
    const geometry = new RoundedBoxGeometry(...size, 2, edge);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  part(root, [width - .02, height - .21, .075], [0, 1.37, -front + .04], shadedOak);
  part(root, [width + .055, .097, depth + .045], [0, height - .043, 0], oak, .018);
  part(root, [width + .032, .046, depth + .032], [0, height - .106, 0], walnut);
  part(root, [width + .016, .128, depth + .02], [0, .12, 0], walnut);
  part(root, [width - .064, .074, depth - .055], [0, .046, -.022], reveal);
  for (const sign of [-1, 1]) {
    part(root, [.077, height - .23, depth], [sign * (width / 2 - .036), 1.36, 0], oak);
    part(root, [jamb, height - .22, .051], [sign * (width / 2 - jamb / 2), 1.36, front - .005], walnut, .007);
  }
  for (const y of [.39, .69, 1.19, 1.69, 2.19]) {
    part(root, [width - .17, .044, depth - .095], [0, y - .022, -.008], oak);
    part(root, [width - .17, .022, .027], [0, y - .029, front - .056], walnut, .005);
  }
  // Diffused shelf wash. The LEDs are concealed behind the front trim.
  part(root, [1.73, .022, .024], [0, 2.53, .174], filament, .006);
  const interior = new THREE.PointLight('#ffd29a', 0, 2.35, 2);
  interior.position.set(0, 1.8, .26);
  root.add(interior);

  const pull = new THREE.CylinderGeometry(.013, .013, .128, 12);
  geometries.push(pull);
  const doorWidth = width / 2 - jamb - .012;
  const doors = [-1, 1].map(side => {
    const hinge = new THREE.Group();
    hinge.position.set(side * (width / 2 - jamb), 0, front + .015);
    root.add(hinge);
    const center = -side * doorWidth / 2;
    part(hinge, [doorWidth, height - .26, .054], [center, 1.36, .014], walnut, .014);
    // One long floating panel plus a lower kick panel, inset within the frame.
    part(hinge, [doorWidth - .10, 1.62, .025], [center, 1.59, .044], doorOak);
    part(hinge, [doorWidth - .10, .535, .025], [center, .522, .044], doorOak);
    part(hinge, [doorWidth - .025, .04, .027], [center, .817, .051], walnut, .006);
    for (const y of [.36, 2.34]) {
      part(hinge, [.033, .074, .013], [-side * .025, y, .048], brass, .004);
    }
    const bar = new THREE.Mesh(pull, brass);
    bar.position.set(-side * (doorWidth - .084), 1.45, .087);
    bar.castShadow = true;
    hinge.add(bar);
    for (const y of [1.40, 1.50]) {
      part(hinge, [.032, .031, .046], [bar.position.x, y, .069], brass, .007);
    }
    return hinge;
  });

  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 768; plaqueCanvas.height = 140;
  const label = plaqueCanvas.getContext('2d')!;
  label.fillStyle = '#edd8b9';
  label.fillRect(0, 0, plaqueCanvas.width, plaqueCanvas.height);
  label.strokeStyle = '#a27a55'; label.lineWidth = 2;
  label.strokeRect(13, 13, 742, 114);
  label.fillStyle = '#543624'; label.textAlign = 'center';
  label.font = '44px "Bradley Hand", "Segoe Print", cursive';
  label.fillText('Little Things from You', 384, 87);
  const plaqueTexture = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTexture.colorSpace = THREE.SRGBColorSpace;
  textures.push(plaqueTexture);
  const plaque = part(root, [1.63, .19, .027], [0, 2.445, -.210], parchment, .012);
  const labelGeometry = new THREE.PlaneGeometry(1.58, .174);
  geometries.push(labelGeometry);
  const paper = new THREE.Mesh(labelGeometry, finish('#fff3dd', .92, plaqueTexture));
  paper.userData.hotspot = plaque.userData.hotspot = 'gift-letter';
  paper.position.copy(plaque.position);
  paper.position.z += .017;
  root.add(paper);

  const shelfObjects = new THREE.Group();
  root.add(shelfObjects);
  const world = new THREE.Vector3();
  return {
    root,
    shelfObjects,
    // These are attachment points on the same board, used for tags and small props.
    worldAt(local: THREE.Vector3) { return root.localToWorld(world.copy(local)).clone(); },
    setOpen(amount: number) {
      doors[0].rotation.y = -1.51 * amount;
      doors[1].rotation.y = 1.51 * amount;
      interior.intensity = .77 * amount;
      filament.emissiveIntensity = .80 * amount;
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      textures.forEach(texture => texture.dispose());
    },
  };
}
