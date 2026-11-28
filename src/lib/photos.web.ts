/**
 * Web photos: resized to max 1600px JPEG and stored as Blobs in IndexedDB.
 * Object URLs are created once at startup so photoUri() can stay synchronous.
 */
import { idbDelete, idbEntries, idbPut } from '@/lib/idb';

const urls = new Map<string, string>();
const MAX_SIDE = 1600;

export async function loadPhotos() {
  try {
    for (const [name, blob] of await idbEntries<Blob>('photos')) {
      urls.set(name, URL.createObjectURL(blob));
    }
  } catch {
    // no photos yet
  }
}

export function photoUri(name: string): string {
  return urls.get(name) ?? '';
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function resize(sourceUri: string): Promise<Blob> {
  const img = await loadImage(sourceUri);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/jpeg', 0.82),
  );
}

export async function importPhoto(sourceUri: string): Promise<string> {
  const blob = await resize(sourceUri);
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  await idbPut('photos', name, blob);
  urls.set(name, URL.createObjectURL(blob));
  return name;
}

export function deletePhoto(name: string) {
  const url = urls.get(name);
  if (url) URL.revokeObjectURL(url);
  urls.delete(name);
  idbDelete('photos', name).catch(() => {});
}

/** For backups: every stored photo as a data URL. */
export async function allPhotosAsDataUrls(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [name, blob] of await idbEntries<Blob>('photos')) {
    out[name] = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }
  return out;
}
