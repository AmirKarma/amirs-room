import { Mesh, PlaneGeometry, ShaderMaterial, type Vector3 } from 'three';

/** A low-cost contact shadow conforming to the same upholstery sampled by the paws. */
export function createZuckerwatteContactShadow() {
  const geometry = new PlaneGeometry(1, 1, 6, 4);
  geometry.rotateX(-Math.PI / 2);
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    uniforms: { opacity: { value: 0 } },
    vertexShader: `varying vec2 textileUV;
      void main() { textileUV = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 textileUV;
      uniform float opacity;
      void main() {
        float radius = length((textileUV - vec2(.5)) * 2.0);
        float alpha = (1.0 - smoothstep(.08, 1.0, radius));
        gl_FragColor = vec4(.112, .073, .045, alpha * alpha * opacity);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const vertices = geometry.attributes.position;
  const basis = vertices.array.slice();
  let lastX = Infinity, lastZ = Infinity, lastY = Infinity, lastYaw = Infinity;

  function update(position: Vector3, yaw: number, resting: boolean, support: (x: number, z: number) => number | undefined) {
    const floor = support(position.x, position.z);
    const height = floor === undefined ? Infinity : position.y - floor;
    mesh.visible = height < .20;
    if (!mesh.visible || floor === undefined) return;
    material.uniforms.opacity.value = (resting ? .33 : .23) * Math.max(0, 1 - height / .20);
    if (Math.abs(position.x - lastX) + Math.abs(position.z - lastZ) < .016 && Math.abs(yaw - lastYaw) < .08 &&
      Math.abs(floor - lastY) < .006) return;
    lastX = position.x;
    lastZ = position.z;
    lastY = floor;
    lastYaw = yaw;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    for (let i = 0; i < vertices.count; i++) {
      const x = basis[i * 3] * .53 - .055;
      const z = basis[i * 3 + 2] * .29;
      const px = position.x + x * cos + z * sin;
      const pz = position.z - x * sin + z * cos;
      // When the ellipse crosses an upholstery edge, let the unprojected vertices fall beneath the fabric.
      const y = support(px, pz) ?? floor - .026;
      vertices.setXYZ(i, px, y + .0021, pz);
    }
    vertices.needsUpdate = true;
  }
  return { mesh, update, dispose: () => { geometry.dispose(); material.dispose(); } };
}
