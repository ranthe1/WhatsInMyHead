/** Reminders aren't available in the web version — these are no-ops. */
import type { Db } from '@/lib/db.web';
import type { Settings } from '@/lib/settings';

export async function ensureNotificationPermission(): Promise<boolean> {
  return false;
}

export async function rescheduleReminders(_db: Db, _settings: Settings) {}
