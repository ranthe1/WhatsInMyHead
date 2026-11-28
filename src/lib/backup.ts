/**
 * Full backup / restore exists only in the web version (see backup.web.ts),
 * where browser storage can be cleared. On iOS the data is in the phone backup.
 */
import type { Db } from '@/lib/db';

export const backupSupported = false;

export async function makeBackup(_db: Db): Promise<string> {
  throw new Error('not supported');
}

export async function pickAndRestoreBackup(): Promise<'restored' | 'cancelled' | 'invalid'> {
  return 'cancelled';
}
