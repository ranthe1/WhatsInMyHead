import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';

import { promptForDate } from '@/data/prompts';
import { addDays, fromKey, todayKey } from '@/lib/dates';
import { getSetting, getWrittenDates } from '@/lib/db';
import type { Settings } from '@/lib/settings';

/**
 * Instead of one repeating alarm, we schedule a separate notification for each
 * of the next N days. That lets every reminder carry *that day's* prompt, and
 * lets us skip days you've already written. iOS allows 64 pending local
 * notifications per app, so we stay under that. The queue is topped up every
 * time the app opens.
 */
const DAYS_AHEAD = 60;

const titles = [
  'Today’s page is waiting',
  'A minute for your journal?',
  'How was today?',
  'Before the day slips away…',
  'Your daybook misses you',
];

export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function shuffleCount(db: SQLiteDatabase, date: string): Promise<number> {
  return getSetting<number>(db, `shuffle:${date}`, 0);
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
    if (written.has(date)) continue; // already wrote — no nagging

    const fireAt = fromKey(date);
    fireAt.setHours(settings.reminderHour, settings.reminderMinute, 0, 0);
    if (fireAt <= now) continue;

    const prompt = promptForDate(date, settings.themes, await shuffleCount(db, date));
    await Notifications.scheduleNotificationAsync({
      content: {
        title: titles[i % titles.length],
        body: prompt.text,
        data: { date },
        sound: 'default',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireAt },
    });
  }
}
