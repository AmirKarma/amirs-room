import * as THREE from 'three';

const WIDTH = .006;
const HALF_THICKNESS = .00012;
const START = .1196;
const TIP = .1515;
const ANCHOR_Y = .01265;
const DESK_Y = .00024;
const ROWS = 24;

function createWeave() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 256 });
  const context = canvas.getContext('2d')!;
  const pixels = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const warp = Math.floor(x / 2);
      const weft = Math.floor(y / 2);
      const over = (warp + weft) % 2 === 0;
      const ridge = over ? x % 2 : y % 2;
      const thread = Math.sin(warp * 12.73 + weft * 5.26) * 1.65;
      const selvedge = x < 2 || x >= canvas.width - 2 ? -5 : 0;
      const finishedEnd = y < 5 ? -3 : 0;
      const grain = (ridge ? 2 : -1.5) + thread + selvedge + finishedEnd;
      const pixel = (y * canvas.width + x) * 4;
      pixels.data[pixel] = 74 + grain;
      pixels.data[pixel + 1] = 82 + grain;
      pixels.data[pixel + 2] = 57 + grain;
      pixels.data[pixel + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createRibbonGeometry() {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const rows: { z: number; x: number; y: number; distance: number }[] = [];

  // The headcap is below the cover hinge and past the ends of both leaves.
  // The fabric clears the board before descending onto the desk.
  for (let row = 0; row <= ROWS; row++) {
    const t = row / ROWS;
    const z = THREE.MathUtils.lerp(START, TIP, t);
    const x = .0047 + .0055 * THREE.MathUtils.smoothstep(t, 0, 1);
    const y = THREE.MathUtils.lerp(ANCHOR_Y, DESK_Y, THREE.MathUtils.smootherstep(z, .1288, .1465));
    const previous = rows[row - 1];
    const distance = previous ? previous.distance + Math.hypot(x - previous.x, y - previous.y, z - previous.z) : 0;
    rows.push({ z, x, y, distance });
  }

  const side = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  for (let row = 0; row <= ROWS; row++) {
    const { x, y, z, distance } = rows[row];
    const from = rows[Math.max(0, row - 1)];
    const to = rows[Math.min(ROWS, row + 1)];
    tangent.set(to.x - from.x, to.y - from.y, to.z - from.z).normalize();
    side.set(tangent.z, 0, -tangent.x).normalize();
    normal.crossVectors(tangent, side).normalize();
    const v = distance / rows[ROWS].distance;
    for (const layer of [1, -1]) {
      for (const edge of [-1, 1]) {
        const across = edge * WIDTH / 2;
        const thickness = layer * HALF_THICKNESS;
        // A straight, sealed end with softly relieved corners instead of a forked tip.
        const endInset = row === ROWS ? .00045 : 0;
        positions.push(x + across * side.x + thickness * normal.x - edge * endInset,
          y + thickness * normal.y, z + across * side.z + thickness * normal.z);
        uvs.push(edge === -1 ? 0 : 1, v);
      }
    }
    if (row === 0) continue;
    const a = (row - 1) * 4;
    const b = row * 4;
    indices.push(
      a, b, a + 1, a + 1, b, b + 1,
      a + 2, a + 3, b + 2, a + 3, b + 3, b + 2,
      a, a + 2, b, b, a + 2, b + 2,
      a + 1, b + 1, a + 3, b + 1, b + 3, a + 3,
    );
  }
  const tip = ROWS * 4;
  indices.push(0, 1, 2, 1, 3, 2, tip, tip + 2, tip + 1, tip + 1, tip + 2, tip + 3);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createNotebookRibbon(shadowMap: THREE.Texture) {
  const texture = createWeave();
  const geometry = createRibbonGeometry();
  const fabric = new THREE.MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: .000028, roughness: .93 });
  const ribbon = new THREE.Mesh(geometry, fabric);
  ribbon.name = 'NotebookRibbonFabric';
  ribbon.receiveShadow = true;
  const positions = geometry.attributes.position as THREE.BufferAttribute;
  positions.setUsage(THREE.DynamicDrawUsage);
  const rest = new Float32Array(positions.array);
  const midpoint = new THREE.Vector3(.008, .004, .141);
  let pulseStarted = -Infinity;
  let lastLift = 0;


  const group = new THREE.Group();
  group.add(ribbon);
  const contactShadows = [
    { x: .0049, y: .01222, z: .1232, width: .0083, length: .0094, opacity: .20 },
    { x: .0092, y: .00009, z: .1465, width: .0115, length: .019, opacity: .36 },
  ].map(({ x, y, z, width, length, opacity }) => {
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, length), new THREE.MeshBasicMaterial({
      map: shadowMap, transparent: true, opacity, depthWrite: false,
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, y, z);
    group.add(shadow);
    return shadow;
  });

  return {
    group,
    worldPoint(out: THREE.Vector3) { return ribbon.localToWorld(out.copy(midpoint)); },
    pulse() { pulseStarted = performance.now(); },
    update(now: number) {
      const p = THREE.MathUtils.clamp((now - pulseStarted) / 370, 0, 1);
      const lift = p < 1 ? Math.sin(Math.PI * p) ** 2 * .0024 : 0;
      if (lift === lastLift) return;
      lastLift = lift;
      for (let i = 0; i < positions.count; i++) {
        const offset = i * 3;
        positions.setY(i, rest[offset + 1] + lift * THREE.MathUtils.smoothstep(rest[offset + 2], .135, .1515));
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
    },
    dispose() {
      geometry.dispose();
      texture.dispose();
      fabric.dispose();
      for (const shadow of contactShadows) {
        shadow.geometry.dispose();
        shadow.material.dispose();
      }
    },
  };
}
