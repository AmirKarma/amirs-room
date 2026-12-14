import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const radius = 1.56;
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

// Sculpted craters and compact volcanic cones matching the B-612 reference silhouette:
// prominent smoking front-right volcano with warm sienna slope, subtle far-left rim vent,
// and crisp rocky craters without exaggerated side horns.
const craters: Crater[] = [
  // Prominent front-left & mid-left craters
  [-.50, .44, .75, .21, .165, .052, 0],
  [-.74, .06, .67, .125, .095, .032, 0],
  [-.44, -.32, .84, .255, .225, .068, 0],
  [-.06, -.02, .99, .155, .125, .042, 0],
  [-.14, -.64, .75, .185, .15, .044, 0],
  // Right-side lower craters
  [.46, -.44, .76, .175, .145, .040, 0],
  [.70, -.12, .70, .135, .105, .030, 0],
  [.20, -.42, .88, .12, .095, .028, 0],
  // Foreground-right active volcano (warm sienna cone with dark smoking mouth)
  [.38, .28, .88, .175, .23, .148, 1],
  // Subtle far-left rim volcano (compact, gentle silhouette bump)
  [-.88, .40, .26, .145, .18, .085, 1],
  // Subtle far-right rim volcano (compact)
  [.92, -.04, .38, .135, .16, .082, 1],
  // Backside craters for visual continuity
  [.65, -.61, -.52, .21, .135, .040, 0],
  [-.55, .32, -.78, .26, .22, .055, 0],
].map(([x, y, z, width, floor, lip, vent]) => ({
  direction: new THREE.Vector3(x, y, z).normalize(), width, floor, lip, vent: Boolean(vent),
}));

const stone = new THREE.Color('#c2ad8e');
const warmSand = new THREE.Color('#d2ba95');
const shadow = new THREE.Color('#4a3f38');
const umber = new THREE.Color('#8c4c34');
const lichen = new THREE.Color('#6a7346');

export function createAsteroid(compact = false) {
  const shape = new THREE.IcosahedronGeometry(1, compact ? 22 : 32);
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
    const largeGrain = rockGrain(x * 7.5, y * 7.5, z * 7.5);
    const coarse = rockGrain(x * 21 + 2, y * 21, z * 21);
    const fine = rockGrain(x * 68, y * 68, z * 68 + 3);
    const summit = smooth(y, .72, .95);
    const relief = (1 - summit * .80) * (.062 * largeGrain + .034 * coarse + .016 * fine);
    let extent = radius + relief;
    let cavity = 0;
    let oxidation = 0;
    let rimHighlight = 0;
    for (const crater of craters) {
      const chord = Math.sqrt(Math.max(0, 2 - 2 * direction.dot(crater.direction)));
      const r = chord / (crater.width * (1 + .13 * largeGrain));
      if (r > 2.05) continue;
      const mouth = 1 - smooth(r, .40, .82);
      const rim = Math.exp(-Math.pow((r - .92) / (crater.vent ? .34 : .19), 2));
      const shoulder = Math.exp(-Math.pow(r / 1.24, 3.6));
      extent += (crater.vent ? crater.lip * (shoulder * .88 + rim * .62) : crater.lip * rim) - crater.floor * mouth;
      cavity = Math.max(cavity, mouth * (crater.vent ? 1 : .82));
      oxidation = Math.max(oxidation, crater.vent ? Math.max(rim, shoulder * .72) : rim * .16);
      rimHighlight = Math.max(rimHighlight, crater.vent ? 0 : rim);
    }
    const naturalY = y * extent - radius;
    const platform = -.016 + .018 * largeGrain + .007 * coarse;
    vertices.setXYZ(i, x * extent, THREE.MathUtils.lerp(naturalY, platform, summit), z * extent * .97);

    // Rich warm sandstone rock with crisp dark crater interiors, oxidized sienna volcanoes, and tucked olive moss
    color.copy(stone).lerp(warmSand, Math.max(0, largeGrain * .45 + rimHighlight * .32));
    color.lerp(shadow, Math.min(.96, cavity * .90 + Math.max(0, -coarse) * .20));
    color.lerp(umber, Math.min(.88, oxidation * .68));
    const moss = smooth(largeGrain * .62 + coarse * .48 + fine * .18, .18, .52);
    color.lerp(lichen, moss * (1 - cavity * .9) * .62).multiplyScalar(1 + .11 * fine);
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .91, metalness: .02 });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStone;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStone = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStone;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 grit = vStone * 96.0;
        float grain = cos(grit.x + sin(grit.y * .79)) * sin(grit.z + cos(grit.y * 1.4));
        float speckle = sin(grit.y * 2.71 + sin(grit.x * 2.87)) * cos(grit.z * 2.56 + grit.x * .91);
        float pores = smoothstep(.55, .92, sin(grit.x * 1.9 + grit.z * 2.1) * cos(grit.y * 2.3 - grit.x * 1.1));
        float gritFade = 1.0 - smoothstep(.23, 1.65, length(fwidth(grit)));
        diffuseColor.rgb *= 1.0 + (grain * .09 + speckle * .075 - pores * .11) * gritFade;
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float rockHeight = (grain + .15 * speckle - .28 * pores) * .00105 * gritFade;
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
