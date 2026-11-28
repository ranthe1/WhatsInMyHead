import { Directory, File, Paths } from 'expo-file-system';

/**
 * Photos are copied into the app's documents folder. We store only the file
 * *name* in the database because iOS changes the absolute container path
 * between app installs/updates.
 */
function photosDir(): Directory {
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export function photoUri(name: string): string {
  return new File(Paths.document, 'photos', name).uri;
}

export async function importPhoto(sourceUri: string): Promise<string> {
  const ext = (sourceUri.split('?')[0].split('.').pop() ?? 'jpg').toLowerCase().slice(0, 5) || 'jpg';
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  await new File(sourceUri).copy(new File(photosDir(), name));
  return name;
}

export function deletePhoto(name: string) {
  try {
    const f = new File(Paths.document, 'photos', name);
    if (f.exists) f.delete();
  } catch {
    // already gone — nothing to do
  }
}
