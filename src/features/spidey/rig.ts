import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const down = v(0, -1, 0);
const slices = 22;
type Ring = [y: number, xRadius: number, zRadius: number, zOffset?: number];
type Part = 'mask' | 'body' | 'arm' | 'leg' | 'red' | 'edge' | 'lens';

function weave(kind: Part) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  const red = '#b3383b', blue = '#243b60';
  c.fillStyle = red; c.fillRect(0, 0, 256, 256);
  if (kind === 'body' || kind === 'arm' || kind === 'leg') {
    c.fillStyle = blue;
    c.beginPath();
    if (kind === 'body') {
      c.moveTo(20, 0); c.lineTo(57, 78); c.quadraticCurveTo(101, 144, 82, 256);
      c.lineTo(174, 256); c.quadraticCurveTo(155, 144, 199, 78); c.lineTo(236, 0);
      c.lineTo(256, 0); c.lineTo(256, 256); c.lineTo(0, 256); c.lineTo(0, 0);
    } else {
      const hem = kind === 'arm' ? 112 : 155;
      const top = kind === 'arm' ? 36 : 0;
      c.moveTo(0, top); c.quadraticCurveTo(128, top + 16, 256, top); c.lineTo(256, hem);
      c.quadraticCurveTo(188, hem + 14, 128, hem - 10);
      c.quadraticCurveTo(64, hem + 14, 0, hem);
    }
    c.closePath(); c.fill();
  }
  const pixels = c.getImageData(0, 0, 256, 256);
  c.lineWidth = kind === 'mask' ? 1.45 : 1.2;
  for (let line = 0; line < 12; line++) {
    const x = line * 256 / 12;
    c.strokeStyle = '#30272ba6';
    c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 9, 55, x - 5, 151, x, 256); c.stroke();
  }
  for (let y = -5; y < 256; y += 24) {
    c.beginPath();
    for (let column = 0; column < 12; column++) {
      const x = column * 256 / 12;
      c.moveTo(x, y); c.quadraticCurveTo(x + 11, y + 11, x + 256 / 12, y);
    }
    c.stroke();
  }
  const ink = c.getImageData(0, 0, 256, 256);
  // Web lines belong to the red panels. Blue panels retain a quiet textile grain.
  for (let i = 0; i < ink.data.length; i += 4) {
    const grain = (((i * 13) ^ (i >>> 5)) % 9) - 4;
    for (let channel = 0; channel < 3; channel++) {
      ink.data[i + channel] = (pixels.data[i] < pixels.data[i + 2] ? pixels.data[i + channel] : ink.data[i + channel]) + grain;
    }
  }
  c.putImageData(ink, 0, 0);
  if (kind === 'body') {
    const emblem = (x: number, y: number, color: string) => {
      c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = color;
      c.lineWidth = 3.2; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.ellipse(0, -4, 4, 11, 0, 0, 2 * Math.PI); c.fill();
      for (const sign of [-1, 1]) for (let i = 0; i < 4; i++) {
        c.beginPath(); c.moveTo(sign * 2, i * 4 - 10);
        c.lineTo(sign * (9 + i * 1.5), i * 11 - 23);
        c.lineTo(sign * (12 + i * 2), i * 15 - 33); c.stroke();
      }
      c.restore();
    };
    emblem(128, 104, '#312632'); emblem(0, 100, '#c34b48'); emblem(256, 100, '#c34b48');
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  return tex;
}

function loft(rings: Ring[], x: number, y: number, z: number) {
  const positions: number[] = [], uv: number[] = [], index: number[] = [];
  rings.forEach(([height, rx, rz, dz = 0], ri) => {
    const vertical = (height - rings.at(-1)![0]) / (rings[0][0] - rings.at(-1)![0]);
    for (let j = 0; j <= slices; j++) {
      const angle = j / slices * Math.PI * 2 - Math.PI;
      positions.push(x + Math.sin(angle) * rx, y + height, z + Math.cos(angle) * rz + dz);
      uv.push(j / slices, vertical);
      if (ri && j) {
        const d = ri * (slices + 1) + j, b = d - slices - 1;
        index.push(b - 1, d - 1, b, d - 1, d, b);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Weld the normals along the UV seam while retaining two texture coordinates.
  const normals = geo.attributes.normal;
  const n = v();
  for (let i = 0; i < rings.length; i++) {
    const first = i * (slices + 1), last = first + slices;
    n.fromBufferAttribute(normals, first).add(v().fromBufferAttribute(normals, last)).normalize();
    normals.setXYZ(first, n.x, n.y, n.z); normals.setXYZ(last, n.x, n.y, n.z);
  }
  return geo;
}

export type AcrobatPose = {
  head: T.Vector3;
  lean: number;
  twist: number;
  hands: [T.Vector3, T.Vector3];
  feet: [T.Vector3, T.Vector3];
  elbows: [T.Vector3, T.Vector3];
  knees: [T.Vector3, T.Vector3];
  gesture?: number;
};

export const scale = 0.29;
const thighs = [.356, .36] as const;
const arms = [.291, .277] as const;

export function makeSpideyRig() {
  const root = new T.Group(), stage = new T.Group();
  root.name = 'Shelf collectible';
  root.add(stage); stage.scale.setScalar(scale);
  const bones: T.Bone[] = [];
  const bone = (name: string, parent: T.Object3D, x: number, y: number, z: number) => {
    const b = new T.Bone();
    b.name = name; b.position.set(x, y, z);
    parent.add(b); bones.push(b);
    return b;
  };
  const hips = bone('Pelvis', stage, 0, 0, 0);
  const spine = bone('Spine', hips, 0, .13, 0);
  const chest = bone('Chest', spine, 0, .19, 0);
  const neck = bone('Neck', chest, 0, .206, 0);
  const skull = bone('Head', neck, 0, .061, 0);
  const parts = new Map<Part, T.BufferGeometry[]>();
  function skin(g: T.BufferGeometry, primary: T.Bone, kind: Part, weights?: (y: number) => [T.Bone, number]) {
    const ids: number[] = [], ws: number[] = [];
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [secondary, weight] = weights?.(p.getY(i)) ?? [primary, 0];
      ids.push(bones.indexOf(primary), bones.indexOf(secondary), 0, 0);
      ws.push(1 - weight, weight, 0, 0);
    }
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(ws, 4));
    const bucket = parts.get(kind) ?? [];
    bucket.push(g); parts.set(kind, bucket);
  }
  const smooth = T.MathUtils.smoothstep;
  skin(loft([[.587,.04,.04],[.52,.069,.061],[.49,.148,.08],[.425,.207,.092],[.346,.178,.098],[.259,.141,.085],[.14,.135,.071],[.06,.169,.087],[-.045,.173,.089],[-.103,.074,.054],[-.115,.001,.001]], 0, 0, 0), spine, 'body',
    y => y > .22 ? [chest, smooth(y, .22, .39)] : [hips, 1 - smooth(y, .045, .18)]);
  skin(loft([[.648,.023,.027],[.616,.048,.045],[.591,.047,.044],[.543,.051,.041],[.505,.059,.046]],0,0,0), neck, 'red');
  skin(loft([[.856,.001,.001],[.831,.068,.071],[.78,.103,.096],[.715,.103,.102],[.66,.089,.092,.004],[.614,.059,.073,.012],[.591,.014,.025,.02]],0,0,0), skull, 'mask');

  function lens(sign: number, outer: boolean) {
    const center = [.05, .720];
    const corners = [[.014,.711],[.023,.693],[.051,.683],[.073,.691],[.090,.721],[.097,.767],[.072,.744],[.045,.727]];
    const map = (x: number, y: number) => {
      const sx = outer ? x : center[0] + (x - center[0]) * .83;
      const sy = outer ? y : center[1] + (y - center[1]) * .83;
      const z = .104 * Math.sqrt(Math.max(.05, 1 - (sx/.112)**2 - ((sy-.723)/.136)**2)) + (outer ? .003 : .005);
      return [sx * sign, sy, z];
    };
    const position = [...map(center[0], center[1]), ...corners.flatMap(([x,y])=>map(x,y))];
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position,3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(position.length / 3 * 2),2));
    g.setIndex(corners.flatMap((_,i)=> sign > 0 ? [0,i+1,(i+1)%corners.length+1] : [0,(i+1)%corners.length+1,i+1]));
    g.computeVertexNormals();
    skin(g, skull, outer ? 'edge' : 'lens');
  }
  type Chain = { upper: T.Bone; lower: T.Bone; end: T.Bone; length: readonly [number, number] };
  const legs: Chain[] = [], sleeves: Chain[] = [];
  for (const sign of [-1,1]) {
    lens(sign,true); lens(sign,false);
    const x = sign * .112;
    const thigh = bone('Thigh', hips, x, -.038, 0);
    const shin = bone('Shin', thigh, 0, -thighs[0], 0);
    const ankle = bone('Ankle', shin, 0, -thighs[1], 0);
    const legY = -.038;
    skin(loft([[.044,.054,.058],[.006,.082,.083],[-.12,.08,.08],[-.248,.064,.061],[-.34,.056,.055],[-.391,.056,.054],[-.46,.06,.062,-.01],[-.56,.049,.051,-.015],[-.69,.035,.038],[-.735,.032,.034]], x, legY, 0),
      thigh, 'leg', y => [shin, 1 - smooth(y, legY-.42, legY-.31)]);
    skin(loft([[.028,.028,.033],[.012,.037,.039],[-.026,.041,.067,.027],[-.06,.044,.089,.043],[-.084,.041,.085,.044],[-.096,.027,.071,.043]],x,legY-thighs[0]-thighs[1],0), ankle, 'red');
    legs.push({ upper:thigh, lower:shin, end:ankle,length:thighs });

    const sx = sign * .204, shoulderY = .444;
    const shoulder = bone('Shoulder',chest,sx,shoulderY-.32,0);
    const elbow = bone('Elbow',shoulder,0,-arms[0],0);
    const wrist = bone('Wrist',elbow,0,-arms[1],0);
    skin(loft([[.067,.006,.009],[.055,.042,.044],[.021,.068,.071],[-.026,.067,.067],[-.065,.063,.061],[-.136,.055,.05],[-.255,.042,.044],[-.3,.04,.044],[-.37,.048,.045],[-.442,.04,.039],[-.54,.031,.027],[-.578,.026,.023]],sx,shoulderY,0),
      shoulder,'arm',y=>[elbow,1-smooth(y,shoulderY-.347,shoulderY-.24)]);
    const wristY = shoulderY-arms[0]-arms[1];
    skin(loft([[.016,.025,.024],[-.013,.044,.024],[-.046,.043,.027,.007],[-.072,.031,.022,.018],[-.082,.015,.013,.024]],sx,wristY,0),wrist,'red');
    for (let finger=0;finger<4;finger++) {
      const offset = (finger-1.5)*.021;
      const length = [.042,.056,.053,.04][finger];
      skin(loft([[.008,.011,.011],[-.012,.011,.012,.008],[-length,.006,.007,.026]],sx+offset,wristY-.062,.01),wrist,'red');
    }
    skin(loft([[.01,.013,.014],[-.013,.012,.014,.02],[-.037,.007,.008,.035]],sx+sign*.044,wristY-.03,.001),wrist,'red');
    sleeves.push({upper:shoulder,lower:elbow,end:wrist,length:arms});
  }

  stage.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones);
  const meshes = [...parts].map(([kind, pieces]) => {
    const geometry = mergeGeometries(pieces);
    pieces.forEach(piece => piece.dispose());
    const texture = ['red','edge','lens'].includes(kind) ? undefined : weave(kind);
    const material = new T.MeshStandardMaterial({
      ...(texture ? { map: texture } : {}),
      color: kind === 'red' ? '#b3383b' : kind === 'edge' ? '#211e26' : kind === 'lens' ? '#caa36c' : '#ffffff',
      roughness: kind === 'lens' ? .53 : .88, side: kind === 'lens' || kind === 'edge' ? T.DoubleSide : T.FrontSide,
    });
    const object = new T.SkinnedMesh(geometry,material);
    object.castShadow = true; object.receiveShadow = true; object.frustumCulled = false;
    stage.add(object);
    object.bind(skeleton);
    return object;
  });

  // Two-bone IK in rig-local space. The pole steers knees/elbows and keeps the soles on the shelf.
  const start = v(), direction = v(), bend = v(), knee = v(), axis = v(), orient = new T.Quaternion(), parentQ = new T.Quaternion();
  const inverseStage = new T.Matrix4(), inverseRotation = new T.Quaternion(), endRotation = new T.Quaternion();
  function aim(b: T.Bone, line: T.Vector3) {
    orient.setFromUnitVectors(down,line.normalize());
    b.parent!.getWorldQuaternion(parentQ).premultiply(inverseRotation).invert();
    b.quaternion.copy(parentQ.multiply(orient));
    b.updateWorldMatrix(false,true);
  }
  function solve(chain: Chain, target: T.Vector3, pole: T.Vector3, angle: number, wrist: boolean) {
    chain.upper.getWorldPosition(start).applyMatrix4(inverseStage);
    direction.subVectors(target,start);
    const [a,b] = chain.length;
    const distance = T.MathUtils.clamp(direction.length(),Math.abs(a-b)+.002,a+b-.002);
    direction.normalize();
    bend.copy(pole).addScaledVector(direction,-pole.dot(direction)).normalize();
    const along = (a*a + distance*distance - b*b) / (2*distance);
    knee.copy(start).addScaledVector(direction,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
    axis.subVectors(knee,start);
    aim(chain.upper,axis);
    axis.copy(start).addScaledVector(direction,distance).sub(knee);
    aim(chain.lower,axis);
    if (wrist) chain.end.rotation.set(angle,0,0);
    else {
      endRotation.setFromAxisAngle(T.Object3D.DEFAULT_UP, angle);
      chain.lower.getWorldQuaternion(parentQ).premultiply(inverseRotation).invert();
      chain.end.quaternion.copy(parentQ.multiply(endRotation));
    }
  }
  return {
    root, stage,
    pose(p: AcrobatPose) {
      spine.rotation.set(p.lean, p.twist*.4, 0);
      chest.rotation.set(-p.lean*.38, p.twist*.6, -p.twist*.16);
      skull.rotation.set(p.head.x,p.head.y,p.head.z);
      root.updateMatrixWorld(true);
      inverseStage.copy(stage.matrixWorld).invert();
      stage.getWorldQuaternion(inverseRotation).invert();
      for (let side=0; side<2; side++) {
        solve(legs[side],p.feet[side],p.knees[side],side ? .18 : -.18,false);
        solve(sleeves[side],p.hands[side],p.elbows[side],side ? (p.gesture ?? 0) : .15,true);
      }
      root.updateMatrixWorld(true);
    },
    grip(out: T.Vector3) {return sleeves[0].end.localToWorld(out.set(0,-.017,.026));},
    dispose() {
      skeleton.dispose();
      meshes.forEach(({geometry,material})=>{geometry.dispose();material.map?.dispose();material.dispose();});
    },
  };
}
