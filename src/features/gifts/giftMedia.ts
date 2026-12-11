import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { galleryClient, studioClient } from '../memories/backend';
import type { PublishedGift } from './catalog';

export const GIFT_BUCKET = 'gift-memories';
const MAX_MODEL_BYTES = 4 * 1024 * 1024;

type GlbDoc = {
  nodes?: unknown[]; meshes?: unknown[]; textures?: unknown[];
  buffers?: { uri?: string; byteLength?: number }[];
  images?: { uri?: string; bufferView?: number }[];
  accessors?: { count?: number }[];
  extensionsUsed?: string[];
};

export async function inspectGiftGlb(blob: Blob) {
  if (blob.size < 24 || blob.size > MAX_MODEL_BYTES) throw new Error('Choose a self-contained GLB under 4 MB.');
  const bytes = await blob.arrayBuffer();
  const header = new DataView(bytes);
  if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2 ||
      header.getUint32(8, true) !== bytes.byteLength || header.getUint32(16, true) !== 0x4e4f534a) {
    throw new Error('This file is not a valid glTF 2.0 binary.');
  }
  const length = header.getUint32(12, true);
  if (length > 160000 || length + 20 > bytes.byteLength) throw new Error('The model metadata is too large.');
  const data = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, length))) as GlbDoc;
  const permitted = new Set(['KHR_materials_unlit', 'KHR_texture_transform', 'KHR_materials_emissive_strength']);
  if (data.buffers?.some(buffer => buffer.uri) || data.images?.some(image => image.uri || image.bufferView === undefined) ||
      data.extensionsUsed?.some(extension => !permitted.has(extension))) {
    throw new Error('Export embedded textures in a standard GLB without external files or compressed extensions.');
  }
  if ((data.nodes?.length ?? 0) > 60 || (data.meshes?.length ?? 0) > 32 || (data.textures?.length ?? 0) > 8 ||
      (data.accessors?.reduce((sum, accessor) => sum + (accessor.count ?? 0), 0) ?? 0) > 150000) {
    throw new Error('Reduce the polygon count, parts, or textures for mobile.');
  }
  return bytes;
}

export function disposeGiftModel(group: THREE.Object3D) {
  const materials = new Set<THREE.Material>(), geometries = new Set<THREE.BufferGeometry>(), textures = new Set<THREE.Texture>();
  group.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    geometries.add(node.geometry);
    for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
      materials.add(mat);
      for (const value of Object.values(mat)) if (value instanceof THREE.Texture) textures.add(value);
    }
    if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
  });
  geometries.forEach(geo => geo.dispose());
  materials.forEach(mat => mat.dispose());
  textures.forEach(texture => {
    texture.dispose();
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) texture.image.close();
  });
}

export async function openGiftGlb(file: Blob) {
  const bytes = await inspectGiftGlb(file);
  const { scene } = await new GLTFLoader().parseAsync(bytes, '');
  try {
    const bounds = new THREE.Box3().setFromObject(scene);
    const size = bounds.getSize(new THREE.Vector3());
    const extent = Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(extent) || extent <= 0) throw new Error('The model has no visible geometry.');
    const center = bounds.getCenter(new THREE.Vector3());
    const normalized = new THREE.Group();
    scene.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z));
    normalized.add(scene);
    normalized.scale.setScalar(.23 / extent);
    normalized.traverse(child => {
      if (child instanceof THREE.Mesh) { child.castShadow = true; child.receiveShadow = true; }
    });
    return normalized;
  } catch (error) {
    disposeGiftModel(scene);
    throw error;
  }
}

export async function readGiftAsset(path: string, privateAsset = false) {
  if (privateAsset && path.startsWith('blob:' + location.origin + '/')) {
    const response = await fetch(path);
    if (!response.ok) throw new Error('The local preview file expired.');
    return response.blob();
  }
  const client = privateAsset ? studioClient : galleryClient;
  if (!client) throw new Error('Gift media is unavailable.');
  const { data, error } = await client.storage.from(GIFT_BUCKET).download(path);
  if (error || !data) throw error ?? new Error('Gift media is unavailable.');
  return data;
}

export async function prepareGiftPhoto(file: File) {
  if (!['image/jpeg','image/webp','image/png'].includes(file.type) || file.size > 4 * 1024 * 1024) {
    throw new Error('Choose a JPEG, PNG or WebP under 4 MB.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 1100 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not prepare the photograph.');
    ctx.fillStyle = '#ede0c9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(data => data ? resolve(data) : reject(new Error('Could not prepare the photograph.')), 'image/jpeg', .88));
  } finally { bitmap.close(); }
}

export async function loadGiftVisual(gift: PublishedGift, privateAsset = false) {
  if (gift.modelUrl) {
    try { return await openGiftGlb(await readGiftAsset(gift.modelUrl, privateAsset)); }
    catch (error) { if (!gift.photoPath && !gift.model) throw error; }
  }
  if (!gift.photoPath || (gift.model && gift.slot !== 'poster')) return null;
  const bitmap = await createImageBitmap(await readGiftAsset(gift.photoPath, privateAsset), { imageOrientation: 'flipY' });
  const texture = new THREE.CanvasTexture(bitmap);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  const wall = gift.slot === 'poster';
  const size = wall ? .5 : .21;
  const longest = Math.max(bitmap.width, bitmap.height);
  const w = size * bitmap.width / longest;
  const h = size * bitmap.height / longest;
  const group = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + .024, h + .024, .023), new THREE.MeshStandardMaterial({ color: '#765139', roughness: .88 }));
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
  frame.position.y = photo.position.y = wall ? 0 : h / 2 + .012;
  photo.position.z = .012;
  frame.castShadow = true;
  group.add(frame, photo);
  return group;
}
