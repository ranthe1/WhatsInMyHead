/**
 * Full backup of everything (trackers, logs, writing, settings and photos) as
 * one JSON file, and restore from it. Browser storage can be wiped (e.g. by
 * clearing Safari data), so this is the safety net for the web version.
 */
import { isSnapshot, upgradeMoods, type Db, type Snapshot } from '@/lib/db.web';
import { idbClear, idbPut } from '@/lib/idb';
import { allPhotosAsDataUrls } from '@/lib/photos.web';

export const backupSupported = true;

type BackupFile = {
  app: 'whatsinmyhead';
  version: 1;
  createdAt: string;
  data: Snapshot;
  photos: Record<string, string>;
};

export async function makeBackup(db: Db): Promise<string> {
  const backup: BackupFile = {
    app: 'whatsinmyhead',
    version: 1,
    createdAt: new Date().toISOString(),
    data: db.data,
    photos: await allPhotosAsDataUrls(),
  };
  return JSON.stringify(backup);
}

function pickFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => resolve(input.files?.[0] ?? null);
    // If the picker is dismissed, some browsers never fire change; resolve on focus-return.
    window.addEventListener('focus', () => setTimeout(() => resolve(input.files?.[0] ?? null), 800), {
      once: true,
    });
    input.click();
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return (await fetch(dataUrl)).blob();
}

/** Replaces everything on this device with the backup, then reloads. */
export async function pickAndRestoreBackup(): Promise<'restored' | 'cancelled' | 'invalid'> {
  const file = await pickFile();
  if (!file) return 'cancelled';
  return restoreFromText(await file.text());
}

/** Reads a backup's date without restoring it (null if it isn't a valid backup). */
export function backupDate(text: string): string | null {
  try {
    const parsed = JSON.parse(text) as BackupFile;
    return parsed?.app === 'whatsinmyhead' && isSnapshot(parsed.data) ? parsed.createdAt : null;
  } catch {
    return null;
  }
}

/** Replaces everything on this device with the given backup, then reloads. */
export async function restoreFromText(text: string): Promise<'restored' | 'invalid'> {
  let parsed: BackupFile;
  try {
    parsed = JSON.parse(text);
  } catch {
    return 'invalid';
  }
  if (parsed?.app !== 'whatsinmyhead' || !isSnapshot(parsed.data)) return 'invalid';

  await idbClear('photos');
  for (const [name, dataUrl] of Object.entries(parsed.photos ?? {})) {
    if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
      await idbPut('photos', name, await dataUrlToBlob(dataUrl));
    }
  }
  upgradeMoods(parsed.data); // backups made before moods became options
  await idbPut('kv', 'snapshot', parsed.data);
  window.location.reload();
  return 'restored';
}
