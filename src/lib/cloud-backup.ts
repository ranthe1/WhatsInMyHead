/**
 * Online backup exists only in the web version (cloud-backup.web.ts).
 * These stubs keep the shared screens type-checked for the native build.
 */
import type { Db } from '@/lib/db';

export const cloudBackupSupported = false;

export type CloudStatus =
  | { state: 'off' }
  | { state: 'idle' | 'saving'; repo: string; lastSuccess?: number }
  | { state: 'error'; repo: string; lastSuccess?: number; message: string };

export const subscribeCloud = (_fn: () => void) => () => {};
export const getCloudStatus = (): CloudStatus => ({ state: 'off' });
export async function connect(
  _repo: string,
  _token: string,
): Promise<{ ok: true; existingBackup: string | null } | { ok: false; message: string }> {
  return { ok: false, message: 'not supported' };
}
export async function disconnect() {}
export async function restoreFromCloud(): Promise<'restored' | 'none' | 'invalid' | { error: string }> {
  return 'none';
}
export async function backupNow(_force = false) {}
export async function startCloudBackup(_db: Db) {}
