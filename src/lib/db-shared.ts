import type { Mood } from '@/constants/theme';

// ---------- types ----------

export type Entry = {
  date: string; // YYYY-MM-DD
  body: string;
  moods: Mood[];
  place: string | null;
  lat: number | null;
  lon: number | null;
  photos: string[]; // file names inside the photos directory
  createdAt: number;
  updatedAt: number;
};

/** "check" = did it / didn't (value 1). "number" = an amount, e.g. minutes of Spanish. */
export type TrackerKind = 'check' | 'number';

export type Tracker = {
  id: number;
  name: string;
  icon: string;
  kind: TrackerKind;
  unit: string | null;
  step: number;
  position: number;
  archived: boolean;
};

/** tracker id → value for one day */
export type DayLogs = Record<number, number>;

export type LogRow = { date: string; tracker_id: number; value: number };

// ---------- helpers ----------

/** A journal page counts as "written" if it has any content at all. */
export function hasContent(e: Pick<Entry, 'body' | 'moods' | 'photos'> | null | undefined): boolean {
  return !!e && (e.body.trim().length > 0 || e.moods.length > 0 || e.photos.length > 0);
}

const MINUTE_UNITS = ['דק׳', "דק'", 'דק', 'דקות', 'min'];

/** 90 minutes → "1 ש׳ 30 דק׳"; other units as-is. */
export function formatAmount(value: number, unit: string | null): string {
  const n = Math.round(value * 100) / 100;
  if (unit && MINUTE_UNITS.includes(unit.trim())) {
    if (n < 60) return `${n} דק׳`;
    const h = Math.floor(n / 60);
    const m = Math.round(n % 60);
    return m ? `${h} ש׳ ${m} דק׳` : `${h} ש׳`;
  }
  return unit ? `${n} ${unit}` : String(n);
}
