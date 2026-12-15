import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createAsteroid } from './asteroid';

const asset = (file: string) => `${import.meta.env.BASE_URL}telescope/${file}`;
const activities = ['Beside the rose', 'Watering the rose', 'Watching the sunset'];

function paintedSky() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;

  // Rich, deep midnight-blue cosmic gradient (stars are rendered in crisp 3D Points)
  const sky = g.createLinearGradient(0, 0, 486, 512);
  sky.addColorStop(0, '#091022');
  sky.addColorStop(.38, '#0f1c38');
  sky.addColorStop(.72, '#0a142a');
  sky.addColorStop(1, '#050915');
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 512);

  // Delicate diagonal Milky Way / cosmic dust band from lower-left to mid-right
  g.save();
  g.translate(262, 286);
  g.rotate(-.34);
  g.scale(1.65, .30);
  const nebula = g.createRadialGradient(0, 0, 6, 0, 0, 180);
  nebula.addColorStop(0, '#4f659448');
  nebula.addColorStop(.42, '#32446e2b');
  nebula.addColorStop(.75, '#1d2b4d12');
  nebula.addColorStop(1, '#10183000');
  g.fillStyle = nebula;
  g.fillRect(-200, -200, 400, 400);
  g.restore();

  // Secondary warm cosmic dust wisp along the right side of the Milky Way
  g.save();
  g.translate(340, 260);
  g.rotate(-.42);
  g.scale(1.2, .22);
  const warmDust = g.createRadialGradient(0, 0, 0, 0, 0, 105);
  warmDust.addColorStop(0, '#c28f6428');
  warmDust.addColorStop(.55, '#6e7da818');
  warmDust.addColorStop(1, '#202b4800');
  g.fillStyle = warmDust;
  g.fillRect(-120, -120, 240, 240);
  g.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function starPointTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0, '#ffffffff');
  grad.addColorStop(.22, '#fff8ece0');
  grad.addColorStop(.52, '#d6e3ff44');
  grad.addColorStop(1, '#00000000');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createStarfield() {
  const count = 420;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  let seed = 612;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    // Spread across the optical cone behind the asteroid so stars stay crisp and circular at any aspect ratio
    const angle = random() * Math.PI * 2;
    const rad = Math.sqrt(random()) * 11.8;
    const z = -14 - random() * 10;
    positions[i * 3] = Math.cos(angle) * rad;
    positions[i * 3 + 1] = Math.sin(angle) * rad - .4;
    positions[i * 3 + 2] = z;
    const tier = random();
    const brightness = tier > .95 ? 1.0 : tier > .75 ? .68 : .36;
    c.set(i % 5 === 0 ? '#ffe3b3' : i % 3 === 0 ? '#bcd4ff' : '#f4efe6').multiplyScalar(brightness);
    c.toArray(colors, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    map: starPointTexture(),
    size: .19,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: .92,
  });
  const points = new THREE.Points(geo, mat);
  points.renderOrder = -1;
  return points;
}

function sunsetFlareTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  const glow = g.createRadialGradient(128, 128, 0, 128, 128, 126);
  glow.addColorStop(0, '#fff2c2ff');
  glow.addColorStop(.12, '#ffd074e6');
  glow.addColorStop(.28, '#ee9e3882');
  glow.addColorStop(.54, '#b8632030');
  glow.addColorStop(.80, '#783c140e');
  glow.addColorStop(1, '#00000000');
  g.fillStyle = glow;
  g.fillRect(0, 0, 256, 256);

  // Subtle diagonal golden sunbeam streak
  g.save();
  g.translate(128, 128);
  g.rotate(-.34);
  g.scale(1.75, .17);
  const beam = g.createRadialGradient(0, 0, 0, 0, 0, 115);
  beam.addColorStop(0, '#ffe29c78');
  beam.addColorStop(.45, '#e89d3e2c');
  beam.addColorStop(1, '#00000000');
  g.fillStyle = beam;
  g.fillRect(-125, -125, 250, 250);
  g.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildEnvironment(renderer?: THREE.WebGLRenderer) {
  if (!renderer) return undefined;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0a1326');

  const warmOrb = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcb77').multiplyScalar(2.6) }),
  );
  warmOrb.position.set(-6, -2.5, 4);

  const coolOrb = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#5f87d8').multiplyScalar(1.35) }),
  );
  coolOrb.position.set(6, 4.5, -4);

  const topSoft = new THREE.Mesh(
    new THREE.SphereGeometry(4, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#273d6b').multiplyScalar(0.9) }),
  );
  topSoft.position.set(0, 7, 2);

  envScene.add(warmOrb, coolOrb, topSoft);
  const target = pmrem.fromScene(envScene, 0.04);
  disposeTree(envScene);
  pmrem.dispose();
  return target;
}

function shadowStamp() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d')!;
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#191118e0');
  gradient.addColorStop(.50, '#24171d80');
  gradient.addColorStop(1, '#24171d00');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function vaporTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const plume = ctx.createRadialGradient(48, 48, 2, 48, 48, 46);
  plume.addColorStop(0, '#dce2ecbf');
  plume.addColorStop(.38, '#c5cedd68');
  plume.addColorStop(.72, '#a7b4c924');
  plume.addColorStop(1, '#a7b4c900');
  ctx.fillStyle = plume;
  ctx.fillRect(0, 0, 96, 96);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function standard(color: THREE.ColorRepresentation, roughness: number, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function lathe(profile: [number, number][], material: THREE.Material, segments = 36) {
  return new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments), material);
}

function curveTube(points: [number, number, number][], thickness: number, material: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 16, thickness, 8, false), material);
}

function soilMoundModel() {
  const group = new THREE.Group();
  const dirt = standard('#5e412c', .97, .01);
  const darkDirt = standard('#4b3322', .98, .01);
  // Organic irregular earth clumps blended gently into the asteroid surface
  for (const [x, y, z, rx, ry, rz, dark] of [
    [0, -.016, 0, .125, .052, .11, false],
    [.065, -.020, .042, .085, .036, .078, true],
    [-.072, -.021, .035, .082, .034, .075, false],
    [.028, -.022, -.068, .076, .032, .070, true],
    [-.048, -.023, -.052, .068, .028, .065, false],
    [.095, -.024, -.018, .055, .024, .052, false],
  ] as [number, number, number, number, number, number, boolean][]) {
    const clump = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), dark ? darkDirt : dirt);
    clump.position.set(x, y, z);
    clump.scale.set(rx, ry, rz);
    group.add(clump);
  }
  return group;
}

function roseModel() {
  const rose = new THREE.Group();
  const stem = standard('#4e6638', .80);
  const foliage = standard('#647e43', .72);
  rose.add(curveTube([[0, 0, 0], [-.014, .15, .004], [.022, .29, -.007], [.005, .44, 0]], .0105, stem));
  const leaf = new THREE.Shape();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(.042, .074, .115, .088, .180, .064);
  leaf.bezierCurveTo(.136, .008, .054, -.032, 0, 0);
  const leafGeometry = new THREE.ShapeGeometry(leaf, 10);
  leafGeometry.computeVertexNormals();
  foliage.side = THREE.DoubleSide;
  for (const [y, angle, scale] of [[.13, .77, .88], [.22, -.56, .92], [.29, .68, .66]]) {
    const joint = new THREE.Group();
    joint.position.y = y;
    joint.rotation.y = angle * 2.7;
    const blade = new THREE.Mesh(leafGeometry, foliage);
    blade.rotation.z = angle * .30;
    blade.scale.setScalar(scale);
    joint.add(blade, curveTube([[0, 0, 0], [.046, .028, .002], [.090, .042, .002]], .0022, stem));
    rose.add(joint);
  }

  // Velvety crimson petals with warm sunset subsurface bounce
  const colors = [
    new THREE.MeshStandardMaterial({ color: '#c81c2c', emissive: '#38060b', roughness: .58, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: '#a81524', emissive: '#290408', roughness: .64, side: THREE.DoubleSide }),
    new THREE.MeshStandardMaterial({ color: '#f04236', emissive: '#440c08', roughness: .52, side: THREE.DoubleSide }),
  ];
  const bloom = new THREE.Group();
  bloom.position.set(.007, .448, 0);
  bloom.rotation.x = .20;
  bloom.scale.setScalar(1.16);
  const tiers = [
    { count: 5, radius: .042, height: .118, width: .026 },
    { count: 7, radius: .084, height: .106, width: .050 },
    { count: 9, radius: .116, height: .085, width: .064 },
  ];
  const petalBuckets: THREE.BufferGeometry[][] = colors.map(() => []);
  const petalDummy = new THREE.Object3D();
  for (const [layer, tier] of tiers.entries()) {
    for (let i = 0; i < tier.count; i++) {
      const petal = new THREE.PlaneGeometry(2, 1, 6, 5);
      const positions = petal.attributes.position;
      for (let j = 0; j < positions.count; j++) {
        const u = positions.getX(j);
        const t = positions.getY(j) + .5;
        const shoulder = Math.sin(Math.PI * (.10 + t * .81)) ** .61;
        const rim = Math.pow(t, 6);
        positions.setXYZ(
          j,
          u * tier.width * shoulder + .007 * t * t,
          tier.height * t - (.029 + layer * .005) * rim + .010 * (1 - u * u) * t,
          .008 + tier.radius * Math.pow(t, .91) - .018 * u * u * t + .009 * rim * Math.cos(u * 2.7 + i),
        );
      }
      petal.computeVertexNormals();
      petalDummy.position.set(0, -layer * .009, 0);
      petalDummy.rotation.set(0, (i + layer * .38) * Math.PI * 2 / tier.count, 0);
      petalDummy.updateMatrix();
      petal.applyMatrix4(petalDummy.matrix);
      petalBuckets[(i + layer) % colors.length].push(petal);
    }
  }
  petalBuckets.forEach((geos, idx) => {
    if (!geos.length) return;
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    bloom.add(new THREE.Mesh(merged, colors[idx]));
  });
  rose.add(bloom);
  return { rose, bloom };
}

function bellModel() {
  const bell = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#dce8f5',
    roughness: .06,
    metalness: .08,
    opacity: .24,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: .05,
    envMapIntensity: 2.0,
  });
  const vessel = lathe(
    [[.204, .024], [.205, .065], [.201, .265], [.196, .395], [.178, .462], [.136, .506], [.084, .534], [.028, .548], [0, .550]],
    glass,
    40,
  );
  vessel.renderOrder = 5;
  const woodBase = standard('#6d5136', .58, .22);
  const brassRing = standard('#9c7f52', .38, .62);
  const base = lathe([[.184, .002], [.220, .008], [.220, .028], [.204, .040], [.188, .044]], woodBase, 40);
  const rimRing = lathe([[.204, .028], [.212, .032], [.206, .042]], brassRing, 40);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.028, 18, 14), glass);
  knob.scale.set(1, .80, 1);
  knob.position.y = .562;
  knob.renderOrder = 5;
  const glint = new THREE.MeshBasicMaterial({ color: '#f5efe2', transparent: true, opacity: .48, depthWrite: false });
  const highlight = curveTube([[.136, .11, .148], [.138, .295, .145], [.126, .412, .129], [.095, .482, .102]], .0042, glint);
  highlight.renderOrder = 6;
  const secondaryGlint = new THREE.MeshBasicMaterial({ color: '#b7d0f2', transparent: true, opacity: .24, depthWrite: false });
  const backHighlight = curveTube([[-.145, .12, -.128], [-.142, .31, -.126], [-.120, .43, -.108]], .0032, secondaryGlint);
  backHighlight.renderOrder = 6;
  bell.add(base, rimRing, vessel, knob, highlight, backHighlight);
  return bell;
}

function wateringCan() {
  const can = new THREE.Group();
  // Vintage galvanized zinc / pewter metal catching warm sunset & cool sky reflections
  const zinc = new THREE.MeshStandardMaterial({ color: '#9ca5ae', roughness: .36, metalness: .74, envMapIntensity: 1.45 });
  const trim = new THREE.MeshStandardMaterial({ color: '#6b747e', roughness: .42, metalness: .78, envMapIntensity: 1.35 });
  can.add(lathe([[0, 0], [.114, 0], [.118, .010], [.114, .050], [.096, .155], [.076, .174], [.068, .177], [.066, .162], [.068, .148]], zinc, 36));
  can.add(curveTube([[-.080, .118, 0], [-.166, .155, -.006], [-.192, .098, -.004], [-.118, .042, 0]], .0125, trim));
  can.add(curveTube([[-.066, .160, 0], [-.064, .232, 0], [.018, .258, 0], [.070, .214, 0], [.068, .162, 0]], .0115, trim));
  can.add(curveTube([[.098, .058, 0], [.188, .102, 0], [.256, .158, 0], [.280, .184, 0]], .0155, zinc));
  const head = new THREE.Mesh(new THREE.CylinderGeometry(.029, .018, .035, 20), trim);
  head.position.set(.290, .190, 0);
  head.rotation.z = -1.05;
  can.add(head);
  const spout = new THREE.Object3D();
  spout.position.set(.298, .196, 0);
  can.add(spout);
  return { can, spout };
}

function eyelidMaterial(eye: THREE.Mesh, blink: { value: number }) {
  if (Array.isArray(eye.material)) return;
  eye.geometry.computeBoundingBox();
  const bounds = eye.geometry.boundingBox;
  if (!bounds) return;
  const min = new THREE.Vector2(bounds.min.x, bounds.min.y);
  const inverse = new THREE.Vector2(1 / Math.max(.001, bounds.max.x - min.x), 1 / Math.max(.001, bounds.max.y - min.y));
  // The lid follows the same skinned corneal surface and receives the same shot lighting.
  const source = eye.material;
  const material = eye.material = source.clone();
  material.onBeforeCompile = shader => {
    shader.uniforms.uLid = blink;
    shader.uniforms.uEyeMin = { value: min };
    shader.uniforms.uEyeInverse = { value: inverse };
    shader.uniforms.uLidColor = { value: new THREE.Color('#d6a17b') };
    shader.uniforms.uLashColor = { value: new THREE.Color('#684533') };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uEyeMin, uEyeInverse;\nvarying vec2 vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = (position.xy - uEyeMin) * uEyeInverse;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLid;\nuniform vec3 uLidColor, uLashColor;\nvarying vec2 vEye;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lidEdge = mix(1.16, -.09, uLid) + .13 * pow(2.0 * vEye.x - 1.0, 2.0);
        float lid = smoothstep(lidEdge, lidEdge + .052, vEye.y);
        float lash = lid * (1.0 - smoothstep(lidEdge + .055, lidEdge + .126, vEye.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uLidColor, uLashColor, lash), lid);
      `);
  };
  material.customProgramCacheKey = () => 'telescope eyelid';
  return source;
}

function disposeTree(scene: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse(object => {
    if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
    if (object instanceof THREE.Mesh || object instanceof THREE.Points) geometries.add(object.geometry);
    if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    }
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
    material.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) texture.dispose();
}

export function createTelescopeWorld(renderer?: THREE.WebGLRenderer) {
  const compact = typeof window !== 'undefined' && (window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .05, 95);
  const sky = paintedSky();
  scene.background = sky;

  // Skip heavy synchronous PMREM cubemap generation on phones so opening the telescope never hangs
  const envTarget = compact ? undefined : buildEnvironment(renderer);
  if (envTarget) scene.environment = envTarget.texture;

  // World-space warm golden sunset flare anchored at the lower-left edge of the eyepiece
  const flareTex = sunsetFlareTexture();
  const flareMat = new THREE.SpriteMaterial({
    map: flareTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: .92,
  });
  const sunsetFlare = new THREE.Sprite(flareMat);
  sunsetFlare.position.set(-2.95, -2.68, -2.4);
  sunsetFlare.scale.set(5.4, 5.4, 1);
  sunsetFlare.renderOrder = 0;
  scene.add(createStarfield(), sunsetFlare);

  const modelRoot = new THREE.Group();
  modelRoot.position.set(.10, .012, .12);
  modelRoot.rotation.y = -1.06;
  scene.add(modelRoot);

  // Cinematic sunset chiaroscuro: warm golden key + golden hair back-rim + cool midnight-blue space rim
  const key = new THREE.DirectionalLight('#ffcb7a', 3.75);
  key.position.set(-5.6, .65, 3.8);
  const hairRim = new THREE.DirectionalLight('#ffbe5e', 2.05);
  hairRim.position.set(-4.0, 1.5, -2.6);
  const fill = new THREE.HemisphereLight('#5c7bb5', '#2a1d14', .56);
  const rim = new THREE.DirectionalLight('#6089db', 1.45);
  rim.position.set(3.8, 3.4, -3.2);

  const rock = createAsteroid(compact);
  rock.scale.set(.92, .88, .93);
  scene.add(key, hairRim, fill, rim, rock);
  let disposed = false;

  // Faint, delicate volcanic smoke drifting from foreground-right volcano and far-left rim vent
  const vapor = vaporTexture();
  const streams = [
    { x: .52, y: -.62, z: 1.38, warm: false, scale: 1.05, opacity: .38 },
    { x: -1.36, y: -.40, z: .34, warm: true, scale: .92, opacity: .32 },
    { x: 1.42, y: -1.36, z: .54, warm: false, scale: .75, opacity: .22 },
  ].map(({ x, y, z, warm, scale, opacity }, group) =>
    Array.from({ length: 5 }, (_, index) => {
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({
        map: vapor,
        transparent: true,
        depthWrite: false,
        opacity: 0,
        color: warm ? '#e2cab4' : '#b7c4da',
      }));
      puff.renderOrder = 3;
      scene.add(puff);
      return { puff, x, y, z, scale, maxOpacity: opacity, phase: index / 5 + group * .13 };
    }),
  ).flat();

  const glass = bellModel();
  const { rose, bloom } = roseModel();
  const soil = soilMoundModel();
  rose.position.set(.12, .024, .86);
  rose.scale.setScalar(1.26);
  const glassAtRest = new THREE.Vector3(.31, 0, -.49);
  const canAtRest = new THREE.Vector3(.60, 0, -.70);
  scene.updateMatrixWorld(true);
  const groundRay = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const localUp = new THREE.Vector3(0, 1, 0);
  const slope = new THREE.Vector3();
  const rockNormalMatrix = new THREE.Matrix3().getNormalMatrix(rock.matrixWorld);
  const toActor = modelRoot.getWorldQuaternion(new THREE.Quaternion()).invert();
  const glassTilt = new THREE.Quaternion();
  const canTilt = new THREE.Quaternion();

  function settleOnRock(point: THREE.Vector3, tilt?: THREE.Quaternion) {
    groundRay.set(modelRoot.localToWorld(point.clone().setY(2)), down);
    const contact = groundRay.intersectObject(rock, false)[0];
    if (!contact) return;
    point.y = modelRoot.worldToLocal(contact.point).y + .005;
    if (tilt && contact.normal) {
      slope.copy(contact.normal).applyNormalMatrix(rockNormalMatrix).applyQuaternion(toActor)
        .lerp(localUp, .46).normalize();
      tilt.setFromUnitVectors(localUp, slope);
    }
  }

  settleOnRock(rose.position);
  soil.position.copy(rose.position);
  settleOnRock(glassAtRest, glassTilt);
  settleOnRock(canAtRest, canTilt);
  glass.position.copy(glassAtRest);
  glass.scale.setScalar(1.04);
  modelRoot.add(soil, rose, glass);

  const { can, spout } = wateringCan();
  can.position.copy(canAtRest);
  can.scale.setScalar(1.26);
  modelRoot.add(can);

  // Grounded contact shadows beneath the rose mound, Prince, glass dome, and watering can
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowStamp(), transparent: true, opacity: .68, depthWrite: false, toneMapped: false });
  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  shadowGeo.rotateX(-Math.PI / 2);
  for (const [x, z, width, depth] of [
    [rose.position.x, rose.position.z, .44, .34],
    [-.02, .16, .94, .70],
    [glassAtRest.x, glassAtRest.z, .44, .44],
    [canAtRest.x, canAtRest.z, .36, .34],
  ]) {
    const patch = new THREE.Mesh(shadowGeo, shadowMat);
    patch.position.set(x, .022, z);
    settleOnRock(patch.position);
    patch.material.polygonOffset = true;
    patch.material.polygonOffsetFactor = -1;
    patch.scale.set(width, 1, depth);
    modelRoot.add(patch);
  }

  const dropsGeo = new THREE.BufferGeometry();
  const stream = new THREE.BufferAttribute(new Float32Array(14 * 3), 3);
  stream.setUsage(THREE.DynamicDrawUsage);
  dropsGeo.setAttribute('position', stream);
  const drops = new THREE.Points(dropsGeo, new THREE.PointsMaterial({ color: '#c4e0e8', size: .018, transparent: true, opacity: .82, depthWrite: false }));
  drops.frustumCulled = false;
  drops.visible = false;
  scene.add(drops);

  // Pre-compile static telescope world shaders asynchronously while the camera zooms into the eyepiece
  if (renderer && typeof renderer.compileAsync === 'function') {
    renderer.compileAsync(scene, camera).catch(() => {});
  }

  let mixer: THREE.AnimationMixer | undefined;
  let rig: THREE.Object3D | undefined;
  let canAnchor: THREE.Object3D | undefined;
  let bellAnchor: THREE.Object3D | undefined;
  let actions: THREE.AnimationAction[] = [];
  let actionIndex = 2;
  let nextTime = 6.2;
  let activeAction: THREE.AnimationAction | undefined;
  let head: THREE.Object3D | undefined;
  let chest: THREE.Object3D | undefined;
  let scarf: THREE.Object3D[] = [];
  const animatedRotations = new Map<THREE.Object3D, THREE.Quaternion>();
  const wind = new THREE.Vector3();
  const boneDirection = new THREE.Vector3();
  const windRotation = new THREE.Quaternion();
  const noRotation = new THREE.Quaternion();
  const parentRotation = new THREE.Quaternion();
  const actorRotation = new THREE.Quaternion();
  const blink = { value: 0 };
  let elapsed = 0;
  let acquisition = 0;
  let activePrev = false;
  let previousTime = 0;
  const spoutPos = new THREE.Vector3();
  const rosePos = new THREE.Vector3();
  const local = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const rootQuaternion = new THREE.Quaternion();
  const yRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(asset('prince.glb')).then(gltf => {
    if (disposed) { disposeTree(gltf.scene); return; }
    rig = gltf.scene;
    rig.visible = false;
    rig.traverse(object => {
      if (object instanceof THREE.SkinnedMesh) object.frustumCulled = false;
      if (object instanceof THREE.Mesh && !Array.isArray(object.material) && object.material instanceof THREE.MeshStandardMaterial) {
        object.material.envMapIntensity = .75;
      }
    });
    modelRoot.add(rig);
    const previousEyeMaterials = new Set<THREE.Material>();
    for (const eyeName of ['Left cornea and sclera', 'Right cornea and sclera']) {
      const eye = rig.getObjectByName(eyeName);
      if (eye instanceof THREE.Mesh) {
        const previous = eyelidMaterial(eye, blink);
        if (previous) previousEyeMaterials.add(previous);
      }
    }
    const usedMaterials = new Set<THREE.Material>();
    const rigTextures = new Set<THREE.Texture>();
    rig.traverse(object => {
      if (object instanceof THREE.Mesh) {
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          usedMaterials.add(material);
          for (const value of Object.values(material)) {
            if (value instanceof THREE.Texture) rigTextures.add(value);
          }
        }
      }
    });
    for (const material of previousEyeMaterials) if (!usedMaterials.has(material)) material.dispose();
    canAnchor = rig.getObjectByName('WaterCan');
    bellAnchor = rig.getObjectByName('GlassBell');
    mixer = new THREE.AnimationMixer(rig);
    actions = activities.flatMap(name => {
      const clip = THREE.AnimationClip.findByName(gltf.animations, name);
      return clip ? [mixer!.clipAction(clip).setLoop(THREE.LoopOnce, 1)] : [];
    });
    for (const action of actions) action.clampWhenFinished = true;
    head = rig.getObjectByName('Head');
    chest = rig.getObjectByName('Chest');
    scarf = ['ScarfA', 'ScarfB', 'ScarfC', 'ScarfD', 'ScarfE'].flatMap(name => {
      const bone = rig!.getObjectByName(name);
      return bone ? [bone] : [];
    });
    for (const bone of [head, chest, ...scarf]) if (bone) animatedRotations.set(bone, bone.quaternion.clone());
    pose(2, nextTime);
    const revealRig = () => {
      if (!disposed && rig) rig.visible = true;
    };
    if (renderer) {
      for (const tex of rigTextures) renderer.initTexture(tex);
      if (typeof renderer.compileAsync === 'function') {
        renderer.compileAsync(rig, camera, scene).then(revealRig, revealRig);
      } else {
        revealRig();
      }
    } else {
      revealRig();
    }
  }).catch(() => { /* The miniature and its rose remain visible after a failed character request. */ });

  function pose(index: number, time: number) {
    const action = actions[index];
    if (!mixer || !action) return;
    if (activeAction !== action) {
      activeAction?.stop();
      activeAction = action.reset().play();
    }
    for (const [bone, base] of animatedRotations) bone.quaternion.copy(base);
    action.time = time;
    mixer.update(0);
    for (const [bone, base] of animatedRotations) base.copy(bone.quaternion);
    actionIndex = index;
    nextTime = time;
  }

  function updateProps(watering: number) {
    if (!rig || !canAnchor || !bellAnchor) return;
    modelRoot.updateMatrixWorld(true);
    modelRoot.getWorldQuaternion(rootQuaternion).invert();
    can.position.copy(canAtRest).lerp(modelRoot.worldToLocal(canAnchor.getWorldPosition(local)), watering);
    bellAnchor.getWorldPosition(local);
    glass.position.copy(glassAtRest).lerp(modelRoot.worldToLocal(local), watering);
    canAnchor.getWorldQuaternion(rotation);
    can.quaternion.copy(canTilt).slerp(rotation.premultiply(rootQuaternion).multiply(yRotation), watering);
    glass.quaternion.copy(glassTilt).slerp(noRotation, watering);
    const pouring = actionIndex === 1 && nextTime > 10.9 && nextTime < 14.2;
    drops.visible = pouring;
    if (!pouring) return;
    spout.getWorldPosition(spoutPos);
    rose.getWorldPosition(rosePos);
    for (let i = 0; i < stream.count; i++) {
      const t = (elapsed * 2.35 + i / stream.count) % 1;
      stream.setXYZ(
        i,
        THREE.MathUtils.lerp(spoutPos.x, rosePos.x, t) + Math.sin(Math.PI * t) * .045,
        THREE.MathUtils.lerp(spoutPos.y, rosePos.y, t * t),
        THREE.MathUtils.lerp(spoutPos.z, rosePos.z, t),
      );
    }
    stream.needsUpdate = true;
  }

  function prepare(now: number, inside: boolean, reduced: boolean, width: number, height: number) {
    const dt = activePrev ? Math.min(.09, Math.max(0, (now - previousTime) / 1000)) : 0;
    previousTime = now;
    activePrev = inside;
    if (inside) acquisition += dt;
    if (inside && !reduced) elapsed += dt;

    // Occasional natural blinking
    const blinkPhase = elapsed % 23.9;
    blink.value = reduced ? 0 : [4.8, 11.7, 18.3, 18.75].reduce((amount, at) => {
      const progress = blinkPhase - at;
      return Math.max(amount, THREE.MathUtils.smoothstep(progress, 0, .085) * (1 - THREE.MathUtils.smoothstep(progress, .108, .247)));
    }, 0);

    if (mixer && actions.length) {
      const fixture = import.meta.env.DEV ? (window as Window & { __telescope3dReview?: { activity: number; seconds: number } }).__telescope3dReview : undefined;
      const t = Math.max(0, elapsed - 3) % 111;
      const quiet = t < 68 || t >= 102;
      let waterWeight = 0;
      if (fixture) {
        pose(fixture.activity, fixture.seconds);
        waterWeight = fixture.activity === 1 ? 1 : 0;
      } else if (t >= 74 && t < 100) {
        pose(1, t - 74);
        waterWeight = THREE.MathUtils.smoothstep(t, 74, 75.6) * (1 - THREE.MathUtils.smoothstep(t, 98.4, 100));
      } else if (t >= 68 && t < 74) {
        pose(2, t - 50);
      } else if (t >= 100 && t < 102) {
        pose(2, (t - 100) * 3.1);
      } else {
        const idle = quiet ? 6.2 + (1 - Math.cos((t < 68 ? t : t - 102) * .18)) * .83 : 6.2;
        pose(2, idle);
      }
      if (!fixture) {
        modelRoot.getWorldQuaternion(actorRotation);
        for (const [i, bone] of scarf.entries()) {
          if (!bone.parent) continue;
          bone.parent.getWorldQuaternion(parentRotation).invert();
          const sway = reduced ? 0 : Math.sin(elapsed * 1.15 - i * .68) * .085;
          // Flow gracefully to the right above the glass dome in a gentle S-wave
          const lift = i === 0 ? .76 : i === 1 ? .74 : i === 2 ? .68 : i === 3 ? .74 : .80;
          wind.set(.26 + sway, lift + sway * .85, -.92).normalize()
            .applyQuaternion(actorRotation).applyQuaternion(parentRotation);
          boneDirection.set(0, 1, 0).applyQuaternion(bone.quaternion);
          windRotation.setFromUnitVectors(boneDirection, wind).slerp(noRotation, i === 0 ? .24 : .14);
          bone.quaternion.premultiply(windRotation);
        }
      }
      if (!reduced && !fixture) {
        if (chest) chest.rotateX(.009 * Math.sin(elapsed * 1.85));
        if (head) head.rotateY(.042 * Math.sin(elapsed * .37));
      }
      if (head && !fixture && waterWeight === 0) head.rotateX(.25 + (reduced ? 0 : .021 * Math.sin(elapsed * .51)));
      updateProps(waterWeight);
    }

    // Faint volcanic smoke drifting organically upward
    for (const { puff, x, y, z, scale, maxOpacity, phase } of streams) {
      const age = ((reduced ? 2.1 : elapsed) * .16 + phase) % 1;
      puff.position.set(x - .08 * age + .11 * Math.sin(age * 5.4 + phase * 6), y + .06 + age * .86, z + .10 * age);
      puff.scale.set((.14 + age * .36) * scale, (.22 + age * .48) * scale, 1);
      puff.material.rotation = age * .75 - phase;
      puff.material.opacity = maxOpacity * Math.sin(age * Math.PI) ** 1.45;
    }

    // Generous negative space matching the approved cinematic reference on both desktop & mobile
    const focus = reduced ? 1 : THREE.MathUtils.smoothstep(acquisition, 0, 2);
    const aspect = width / Math.max(1, height);
    const portrait = aspect < .85;
    const distance = portrait ? Math.max(15.2, 9.5 / aspect) : 11.2;
    const settle = distance * (1.15 - .15 * focus);
    camera.aspect = aspect;
    camera.position.set(-settle * .055, settle * .20, settle);
    camera.lookAt(.04, portrait ? -.48 : -.56, .02);
    camera.updateProjectionMatrix();

    // Slow, poetic golden sunset lighting variation
    const lightPulse = reduced ? 0 : Math.sin(elapsed * .18);
    key.intensity = 3.75 + .14 * lightPulse;
    hairRim.intensity = 2.05 + .09 * lightPulse;
    flareMat.opacity = .88 + .06 * lightPulse;

    // Delicate flower movement
    rose.rotation.z = reduced ? 0 : Math.sin(elapsed * .68) * .018;
    bloom.rotation.z = .025 + (reduced ? 0 : Math.sin(elapsed * .60) * .026);
  }

  function dispose() {
    disposed = true;
    mixer?.stopAllAction();
    if (rig) mixer?.uncacheRoot(rig);
    sky.dispose();
    flareTex.dispose();
    envTarget?.dispose();
    disposeTree(scene);
  }

  return { scene, camera, prepare, dispose };
}
