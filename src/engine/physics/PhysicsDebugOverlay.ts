import * as THREE from 'three';
import type { PhysicsWorld } from './PhysicsWorld';

const MAX_COLLIDER_VERTS = 16384;
const MAX_RAY_VERTS = 512;

/**
 * Development-only 3D Physics Debug Visualizer.
 * Reuses Three.js upload buffers while Rapier supplies collider debug data.
 */
export class PhysicsDebugOverlay {
  readonly group = new THREE.Group();

  private readonly colGeo: THREE.BufferGeometry;
  private readonly colPos: Float32Array;
  private readonly colColor: Float32Array;
  private readonly colLines: THREE.LineSegments;
  private readonly colMat: THREE.LineBasicMaterial;

  private readonly rayGeo: THREE.BufferGeometry;
  private readonly rayPos: Float32Array;
  private readonly rayColor: Float32Array;
  private readonly rayLines: THREE.LineSegments;
  private readonly rayMat: THREE.LineBasicMaterial;

  private readonly rayColorScratch = new THREE.Color();
  private readonly hitMarkers: THREE.Mesh[] = [];
  private readonly hitMarkerGeo: THREE.SphereGeometry;
  private readonly hitMarkerMat: THREE.MeshBasicMaterial;

  showColliders = true;
  showRays = true;

  constructor() {
    this.group.name = 'PhysicsDebugOverlay';

    this.colPos = new Float32Array(MAX_COLLIDER_VERTS * 3);
    this.colColor = new Float32Array(MAX_COLLIDER_VERTS * 3);
    this.colGeo = new THREE.BufferGeometry();
    this.colGeo.setAttribute('position', new THREE.BufferAttribute(this.colPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.colGeo.setAttribute('color', new THREE.BufferAttribute(this.colColor, 3).setUsage(THREE.DynamicDrawUsage));
    this.colGeo.setDrawRange(0, 0);
    this.colMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthTest: true,
    });
    this.colLines = new THREE.LineSegments(this.colGeo, this.colMat);
    this.colLines.frustumCulled = false;
    this.group.add(this.colLines);

    this.rayPos = new Float32Array(MAX_RAY_VERTS * 3);
    this.rayColor = new Float32Array(MAX_RAY_VERTS * 3);
    this.rayGeo = new THREE.BufferGeometry();
    this.rayGeo.setAttribute('position', new THREE.BufferAttribute(this.rayPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.rayGeo.setAttribute('color', new THREE.BufferAttribute(this.rayColor, 3).setUsage(THREE.DynamicDrawUsage));
    this.rayGeo.setDrawRange(0, 0);
    this.rayMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      depthTest: false,
    });
    this.rayLines = new THREE.LineSegments(this.rayGeo, this.rayMat);
    this.rayLines.frustumCulled = false;
    this.rayLines.renderOrder = 999;
    this.group.add(this.rayLines);

    this.hitMarkerGeo = new THREE.SphereGeometry(0.024, 10, 10);
    this.hitMarkerMat = new THREE.MeshBasicMaterial({ color: '#52C48C', depthTest: false });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(this.hitMarkerGeo, this.hitMarkerMat);
      m.visible = false;
      m.renderOrder = 1000;
      this.group.add(m);
      this.hitMarkers.push(m);
    }
  }

  update(world: PhysicsWorld) {
    this.colLines.visible = this.showColliders;
    if (this.showColliders) {
      const { vertices, colors } = world.getDebugBuffers();
      const vertCount = Math.min(Math.floor(vertices.length / 3), MAX_COLLIDER_VERTS);
      this.colPos.set(vertices.subarray(0, vertCount * 3));
      for (let i = 0; i < vertCount; i++) {
        this.colColor[i * 3] = colors[i * 4];
        this.colColor[i * 3 + 1] = colors[i * 4 + 1];
        this.colColor[i * 3 + 2] = colors[i * 4 + 2];
      }
      this.uploadLines(this.colGeo, vertCount);
    }

    this.rayLines.visible = this.showRays;
    for (const m of this.hitMarkers) m.visible = false;
    if (this.showRays) {
      const rays = world.getDebugRays();
      const tmpCol = this.rayColorScratch;
      let vIdx = 0;
      let markerIdx = 0;
      for (const r of rays) {
        if (vIdx + 2 > MAX_RAY_VERTS) break;
        tmpCol.setHex(r.color);
        this.rayPos[vIdx * 3] = r.origin[0];
        this.rayPos[vIdx * 3 + 1] = r.origin[1];
        this.rayPos[vIdx * 3 + 2] = r.origin[2];
        this.rayColor[vIdx * 3] = tmpCol.r;
        this.rayColor[vIdx * 3 + 1] = tmpCol.g;
        this.rayColor[vIdx * 3 + 2] = tmpCol.b;
        vIdx++;

        this.rayPos[vIdx * 3] = r.end[0];
        this.rayPos[vIdx * 3 + 1] = r.end[1];
        this.rayPos[vIdx * 3 + 2] = r.end[2];
        this.rayColor[vIdx * 3] = tmpCol.r;
        this.rayColor[vIdx * 3 + 1] = tmpCol.g;
        this.rayColor[vIdx * 3 + 2] = tmpCol.b;
        vIdx++;

        if (r.hit && markerIdx < this.hitMarkers.length) {
          const marker = this.hitMarkers[markerIdx++];
          marker.position.set(r.end[0], r.end[1], r.end[2]);
          marker.visible = true;
        }
      }
      this.uploadLines(this.rayGeo, vIdx);
    }
  }

  private uploadLines(geometry: THREE.BufferGeometry, vertices: number) {
    geometry.setDrawRange(0, vertices);
    if (!vertices) return;
    for (const name of ['position', 'color']) {
      const attr = geometry.getAttribute(name) as THREE.BufferAttribute;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, vertices * 3);
      attr.needsUpdate = true;
    }
  }

  dispose() {
    this.colGeo.dispose();
    this.colMat.dispose();
    this.rayGeo.dispose();
    this.rayMat.dispose();
    this.hitMarkerGeo.dispose();
    this.hitMarkerMat.dispose();
  }
}
