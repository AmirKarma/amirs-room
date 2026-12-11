import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { GiftModel } from './catalog';

export function makeGiftMiniature(kind: GiftModel) {
  const group = new THREE.Group();
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const material = (color: string, roughness = .79, emissive?: string) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity: emissive ? .36 : 0 });
    materials.push(mat);
    return mat;
  };
  const clay = () => material('#a75b3e', .89);
  const cream = () => material('#e0cba6', .66);
  const dark = () => material('#342922', .8);
  const mesh = (geometry: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    const part = new THREE.Mesh(geometry, mat);
    part.position.set(x, y, z);
    part.castShadow = true;
    part.receiveShadow = true;
    group.add(part);
    geometries.push(geometry);
    return part;
  };
  const rounded = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 2, Math.min(.009, d / 4));
  const rotate = (part: THREE.Mesh, x: number, y: number, z: number) => {
    part.rotation.set(x, y, z);
    return part;
  };
  const loft = (points: [number, number][], mat: THREE.Material) =>
    mesh(new THREE.LatheGeometry(points.map(([r,y]) => new THREE.Vector2(r,y)), 24), mat);
  const ellipsoid = (r: number, mat: THREE.Material, position: [number, number, number], size: [number, number, number]) => {
    const part = mesh(new THREE.SphereGeometry(r, 14, 8), mat, ...position);
    part.scale.set(...size);
    return part;
  };
  switch (kind) {
    case 'plant': {
      loft([[0, .003], [.060, .003], [.084, .102], [.086, .124], [.071, .124], [.066, .098], [0, .098]], clay());
      mesh(new THREE.CylinderGeometry(.066,.06,.008,16), dark(), 0,.108);
      const leaf = material('#67774a'), stem = material('#43543b');
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4, y = .168 + (i % 3) * .026;
        const x = Math.cos(a) * .074, z = Math.sin(a) * .068;
        const flow = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,.108,0), new THREE.Vector3(x*.25,y,z*.22), new THREE.Vector3(x,y,z));
        mesh(new THREE.TubeGeometry(flow,5,.004,5), stem);
        rotate(ellipsoid(.046, leaf, [x*1.03,y+.016,z*1.03], [1,.19,.56]), a*.32, -a, .37);
      }
      break;
    }
    case 'mug': {
      const glaze = material('#738896', .45);
      loft([[0,.004],[.069,.004],[.076,.038],[.079,.152],[.069,.154],[.066,.022],[0,.022]],glaze);
      rotate(mesh(new THREE.TorusGeometry(.049,.011,9,16,Math.PI*1.66),glaze,.093,.092,0), 0,0,-2.62);
      break;
    }
    case 'yarn': {
      const base = material('#a75e49'), thread = material('#c5866d');
      ellipsoid(.090, base, [0,.088,0], [1,.95,.93]);
      for (let i = 0; i < 9; i++) {
        const angle = i * .39;
        rotate(mesh(new THREE.TorusGeometry(.088,.003,5,21),thread,0,.088,0),.5+angle,angle*.24,angle);
      }
      const end = new THREE.CubicBezierCurve3(new THREE.Vector3(.076,.056,.046),new THREE.Vector3(.085,.01,.11),new THREE.Vector3(.13,.009,.05),new THREE.Vector3(.136,.008,.088));
      mesh(new THREE.TubeGeometry(end,12,.003,5), thread);
      break;
    }
    case 'candle': {
      const jar = material('#9b5934', .49);
      loft([[0,.004],[.068,.004],[.071,.128],[.065,.134],[.059,.13],[.058,.09],[0,.09]],jar);
      mesh(new THREE.CylinderGeometry(.057,.057,.006,20), cream(),0,.102);
      mesh(rounded(.076,.046,.006), cream(),0,.064,.069);
      ellipsoid(.021, material('#ffd28b', .66, '#ffb158'), [0,.144,0],[.39,1,.4]);
      break;
    }
    case 'vinyl': {
      const paper = material('#9a6350'), black = dark(), sticker = cream();
      rotate(mesh(rounded(.204,.216,.019),paper,-.027,.112,-.022),0,-.18,.06);
      rotate(mesh(new THREE.CylinderGeometry(.089,.089,.009,30),black,.036,.105,.034),Math.PI / 2,0,0);
      rotate(mesh(new THREE.CylinderGeometry(.026,.026,.015,18),sticker,.036,.105,.035),Math.PI / 2,0,0);
      mesh(new THREE.SphereGeometry(.006,8,6),black,.036,.105,.044);
      break;
    }
    case 'print': {
      const brown = material('#674431');
      mesh(rounded(.216,.176,.029),brown,0,.092,.017);
      mesh(rounded(.185,.146,.017), cream(),0,.092,.029);
      mesh(rounded(.154,.112,.014),material('#d9c4a4'),0,.094,.038);
      break;
    }
    case 'hare': {
      const porcelain = cream();
      ellipsoid(.086,porcelain,[0,.066,-.017],[.76,.75,1.05]);
      ellipsoid(.052,porcelain,[.009,.124,.038],[.64,1,.76]);
      for (const sign of [-1,1]) {
        rotate(ellipsoid(.052,porcelain,[.009 + sign*.021,.193,.026],[.25,1,.34]),-.25,0,-sign*.17);
      }
      ellipsoid(.024,porcelain,[0,.065,-.097],[1,1,1]);
      break;
    }
    case 'lamp': {
      const base = material('#96946a',.6);
      loft([[0,.002],[.057,.002],[.061,.014],[.032,.024],[.017,.041],[.012,.151]],base);
      loft([[.080,.125],[.074,.136],[.050,.218],[.044,.224],[.042,.219],[.067,.135],[.074,.125]],material('#d9b786',.81,'#d39243'));
      break;
    }
  }
  return {
    group,
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(mat => mat.dispose());
    },
  };
}
