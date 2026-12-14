import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const radius = 1.61;
const smooth = THREE.MathUtils.smoothstep;

function rockGrain(x: number, y: number, z: number) {
  return Math.sin(x + Math.sin(y * .88)) * Math.cos(y + z * .47) * Math.sin(z + x * .49);
}

interface Crater {
  direction: THREE.Vector3;
  width: number;
  floor: number;
  lip: number;
  vent: boolean;
}

// Sculpt marks are individually placed on the miniature, including the three volcanic mouths.
const craters: Crater[] = [
  [-.48, .55, .81, .212, .16, .055, 0],
  [-.73, .12, .70, .105, .078, .031, 0],
  [-.40, -.27, .88, .257, .23, .078, 0],
  [.04, .11, 1, .146, .105, .040, 0],
  [.47, -.46, .74, .155, .13, .036, 0],
  [.72, -.10, .71, .118, .10, .027, 0],
  [.29, .42, .86, .154, .22, .192, 1],
  [-.83, .67, .23, .170, .24, .225, 1],
  [.91, .04, .29, .152, .20, .195, 1],
  [.65, -.61, -.52, .211, .135, .040, 0],
  [-.55, .32, -.78, .275, .24, .060, 0],
].map(([x, y, z, width, floor, lip, vent]) => ({
  direction: new THREE.Vector3(x, y, z).normalize(), width, floor, lip, vent: Boolean(vent),
}));

const stone = new THREE.Color('#a79b88');
const shadow = new THREE.Color('#71665b');
const umber = new THREE.Color('#845b46');
const lichen = new THREE.Color('#767650');

export function createAsteroid() {
  const shape = new THREE.IcosahedronGeometry(1, 42);
  shape.deleteAttribute('normal');
  shape.deleteAttribute('uv');
  const geometry = mergeVertices(shape);
  shape.dispose();
  const vertices = geometry.attributes.position;
  const colors = new Float32Array(vertices.count * 3);
  const direction = new THREE.Vector3();
  const color = new THREE.Color();

  for (let i = 0; i < vertices.count; i++) {
    direction.fromBufferAttribute(vertices, i).normalize();
    const { x, y, z } = direction;
    const largeGrain = rockGrain(x * 8, y * 8, z * 8);
    const coarse = rockGrain(x * 23 + 2, y * 23, z * 23);
    const fine = rockGrain(x * 75, y * 75, z * 75 + 3);
    const summit = smooth(y, .70, .94);
    const relief = (1 - summit * .82) * (.078 * largeGrain + .039 * coarse + .018 * fine);
    let extent = radius + relief;
    let cavity = 0;
    let oxidation = 0;
    for (const crater of craters) {
      const chord = Math.sqrt(Math.max(0, 2 - 2 * direction.dot(crater.direction)));
      const r = chord / (crater.width * (1 + .14 * largeGrain));
      if (r > 1.9) continue;
      const mouth = 1 - smooth(r, .43, .85);
      const rim = Math.exp(-Math.pow((r - .93) / (crater.vent ? .31 : .20), 2));
      const shoulder = Math.exp(-Math.pow(r / 1.14, 4));
      extent += (crater.vent ? crater.lip * (shoulder + rim * .77) : crater.lip * rim) - crater.floor * mouth;
      cavity = Math.max(cavity, mouth * (crater.vent ? 1 : .72));
      oxidation = Math.max(oxidation, crater.vent ? rim : rim * .22);
    }
    const naturalY = y * extent - radius;
    const platform = -.018 + .022 * largeGrain + .008 * coarse;
    vertices.setXYZ(i, x * extent, THREE.MathUtils.lerp(naturalY, platform, summit), z * extent * .97);
    color.copy(stone).lerp(shadow, Math.min(.95, cavity * .85 + Math.max(0, -coarse) * .19));
    color.lerp(umber, oxidation * .56);
    const moss = smooth(largeGrain * .65 + coarse * .44 + fine * .15, .16, .49);
    color.lerp(lichen, moss * (1 - cavity) * .73).multiplyScalar(1 + .12 * fine);
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93 });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStone;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStone;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 grit = vStone * 98.0;
        float grain = cos(grit.x + sin(grit.y * .79)) * sin(grit.z + cos(grit.y * 1.4));
        float speckle = sin(grit.y * 2.71 + sin(grit.x * 2.87)) * cos(grit.z * 2.56 + grit.x * .91);
        float gritFade = 1.0 - smoothstep(.23, 1.65, length(fwidth(grit)));
        diffuseColor.rgb *= 1.0 + (grain * .087 + speckle * .075) * gritFade;
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float rockHeight = (grain + .13 * speckle) * .00085 * gritFade;
        vec3 stoneDx = dFdx(-vViewPosition);
        vec3 stoneDy = dFdy(-vViewPosition);
        vec3 gradX = cross(stoneDy, normal);
        vec3 gradY = cross(normal, stoneDx);
        float stoneDet = dot(stoneDx, gradX);
        vec3 rockGradient = sign(stoneDet) * (dFdx(rockHeight) * gradX + dFdy(rockHeight) * gradY);
        normal = normalize(max(abs(stoneDet), 1e-8) * normal - rockGradient);
      `);
  };

  const rock = new THREE.Mesh(geometry, material);
  rock.name = 'B-612 · sculpted rock, craters and vents';
  return rock;
}
