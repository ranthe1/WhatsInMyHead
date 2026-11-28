/** Dates are stored as local-time "YYYY-MM-DD" keys — one journal page per day. */

export const LOCALE = 'he-IL';

const pad = (n: number) => String(n).padStart(2, '0');

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * The app's day doesn't flip at midnight: until `dayStartHour` (default 6:00)
 * it's still the previous day, so writing at 1 AM lands on the day you lived.
 * Set from Settings via setDayStartHour().
 */
let dayStartHour = 6;
export const DEFAULT_DAY_START_HOUR = 6;

export function setDayStartHour(h: number) {
  dayStartHour = Math.max(0, Math.min(12, Math.round(h)));
}

export function getDayStartHour() {
  return dayStartHour;
}

/** The app's current day as YYYY-MM-DD. */
export function todayKey(now = new Date(), startHour = dayStartHour): string {
  const d = new Date(now);
  if (d.getHours() < startHour) d.setDate(d.getDate() - 1);
  return toKey(d);
}

/** The app's current day as a Date (local midnight of that day). */
export function todayDate(): Date {
  return fromKey(todayKey());
}

/** True between midnight and the day switch, when the app still shows yesterday. */
export function isLateNight(now = new Date()): boolean {
  return todayKey(now) !== toKey(now);
}

export function addDays(key: string, days: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + days);
  return toKey(d);
}

export function isValidKey(key: unknown): key is string {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key) && !isNaN(fromKey(key).getTime());
}

export function formatLong(key: string): string {
  return fromKey(key).toLocaleDateString(LOCALE, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShort(key: string): string {
  return fromKey(key).toLocaleDateString(LOCALE, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function monthLabel(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 5) return 'לילה טוב';
  if (h < 12) return 'בוקר טוב';
  if (h < 17) return 'צהריים טובים';
  if (h < 22) return 'ערב טוב';
  return 'לילה טוב';
}

export function formatTime(hour: number, minute: number): string {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' });
}
