import { assetPath, mediaBucket, type Memory, type MediaVariant, studioClient, variants } from './backend';

export const imageAccept = 'image/jpeg,image/png,image/webp,.heic,.heif';
export const maxUploadBytes = 24 * 1024 * 1024;

async function validateImage(file: File) {
  if (!file.size || file.size > maxUploadBytes) throw new Error('Choose a photo up to 24 MB.');
  const b = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const str = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  const jpeg = b[0] === 255 && b[1] === 216 && b[2] === 255;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => byte === b[i]);
  const webp = str(0, 4) === 'RIFF' && str(8, 12) === 'WEBP';
  const heif = str(4, 8) === 'ftyp' && /^(heic|heix|hevc|hevx|mif1|msf1)$/.test(str(8, 12));
  const types = jpeg ? ['image/jpeg', 'image/jpg'] : png ? ['image/png'] : webp ? ['image/webp']
    : heif ? ['image/heic', 'image/heif'] : [];
  if (!types.length || (file.type && file.type !== 'application/octet-stream' && !types.includes(file.type))) {
    throw new Error('This file is not a supported JPEG, PNG, WebP or HEIF photo.');
  }
}

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not encode the photo.')), type, quality));

export async function preparePhoto(file: File) {
  await validateImage(file);
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error('This browser could not decode the photo. Export it as JPEG or PNG and try again.'); }
  const canvas = document.createElement('canvas');
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 64_000_000) throw new Error('The image exceeds 64 megapixels.');
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Photo processing is unavailable in this browser.');
    const formats = { thumb: [360, .80], room: [1000, .88], detail: [2560, .91] };
    const webp = canvas.toDataURL('image/webp').startsWith('data:image/webp');
    const format = webp ? 'webp' : 'jpg';
    const blobs = {} as Record<MediaVariant, Blob>;
    for (const variant of variants) {
      const [limit, quality] = formats[variant];
      const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.fillStyle = '#f4ead7';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      // Encoding decoded pixels strips source metadata, including GPS and original EXIF.
      blobs[variant] = await encode(canvas, webp ? 'image/webp' : 'image/jpeg', quality);
      if (blobs[variant].size > 8 * 1024 * 1024) throw new Error('The optimized image exceeds the storage limit.');
    }
    return { format, blobs, width: canvas.width, height: canvas.height } as const;
  } finally { bitmap.close(); canvas.width = canvas.height = 1; }
}

type Revision = Pick<Memory, 'id' | 'asset_format' | 'asset_revision' | 'width' | 'height'>;
export async function removeRevision(memory: Revision) {
  const result = await studioClient!.storage.from(mediaBucket).remove(variants.map(variant => assetPath(memory, variant)));
  return result.error;
}

export async function uploadRevision(id: string, photo: Awaited<ReturnType<typeof preparePhoto>>) {
  const revision: Revision = { id, asset_revision: crypto.randomUUID(), asset_format: photo.format, width: photo.width, height: photo.height };
  try {
    for (const variant of variants) {
      const blob = photo.blobs[variant];
      const { error } = await studioClient!.storage.from(mediaBucket).upload(assetPath(revision, variant), blob, {
        contentType: blob.type, cacheControl: '0', upsert: false,
      });
      if (error) throw error;
    }
    return revision;
  } catch (error) {
    await removeRevision(revision).catch(() => {});
    throw error;
  }
}
