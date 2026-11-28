import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';

import { addDays, fromKey, todayKey } from '@/lib/dates';
import { getWrittenDates } from '@/lib/db';
import type { Settings } from '@/lib/settings';

/**
 * One notification per upcoming day (rather than a single repeating alarm) so
 * we can skip days you've already journaled. iOS allows 64 pending local
 * notifications per app; the queue is topped up every time the app opens.
 */
const DAYS_AHEAD = 60;

const messages: [string, string][] = [
  ['End of day check-in', 'Tick off today and write a few lines.'],
  ['How did today go?', 'Two minutes: your checkmarks and a short note.'],
  ['Before the day slips away…', 'Log what you did and how it felt.'],
  ['Time to close the day', 'What happened today? Kuntz is listening.'],
];

export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function rescheduleReminders(db: SQLiteDatabase, settings: Settings) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.reminderEnabled) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;

  const written = new Set(await getWrittenDates(db));
  const now = new Date();
  const start = todayKey();

  for (let i = 0; i < DAYS_AHEAD; i++) {
    const date = addDays(start, i);
    if (written.has(date)) continue; // already journaled — no nagging

    const fireAt = fromKey(date);
    fireAt.setHours(settings.reminderHour, settings.reminderMinute, 0, 0);
    if (fireAt <= now) continue;

    const [title, body] = messages[i % messages.length];
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { date }, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireAt },
    });
  }
}
