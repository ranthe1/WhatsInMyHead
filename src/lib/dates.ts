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

export function todayKey(): string {
  return toKey(new Date());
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
