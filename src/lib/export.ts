import type { Db } from '@/lib/db';

import { moodLabel } from '@/constants/theme';
import { LOCALE, fromKey } from '@/lib/dates';
import { getAllEntries, getAllLogs, getTrackers } from '@/lib/db';

/** Quote a CSV cell (handles commas, quotes and line breaks in journal text). */
function cell(v: string | number | null | undefined): string {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Everything as one spreadsheet: one row per day, newest first.
 * Columns: date, weekday, mood, one column per tracker, place, journal text.
 * Starts with a UTF-8 BOM so Excel shows Hebrew correctly.
 */
export async function buildCsv(db: Db): Promise<string> {
  const trackers = await getTrackers(db, true);
  const logs = await getAllLogs(db);
  const entries = await getAllEntries(db);

  const entryByDate = new Map(entries.map((e) => [e.date, e]));
  const logsByDate = new Map<string, Map<number, number>>();
  for (const l of logs) {
    if (!logsByDate.has(l.date)) logsByDate.set(l.date, new Map());
    logsByDate.get(l.date)!.set(l.tracker_id, l.value);
  }
  const dates = [...new Set([...entryByDate.keys(), ...logsByDate.keys()])].sort().reverse();

  // Show removed trackers only if they have history.
  const loggedIds = new Set(logs.map((l) => l.tracker_id));
  const cols = trackers.filter((t) => !t.archived || loggedIds.has(t.id));

  const header = [
    'תאריך',
    'יום',
    'מצב רוח',
    ...cols.map((t) => (t.kind === 'number' && t.unit ? `${t.name} (${t.unit})` : t.name)),
    'מקום',
    'יומן',
  ];

  const rows = dates.map((date) => {
    const e = entryByDate.get(date);
    const dayLogs = logsByDate.get(date);
    return [
      date,
      fromKey(date).toLocaleDateString(LOCALE, { weekday: 'long' }),
      (e?.moods ?? []).map((m) => `${m} ${moodLabel(m)}`).join(', '),
      ...cols.map((t) => {
        const v = dayLogs?.get(t.id);
        if (v == null) return '';
        return t.kind === 'check' ? '✓' : v;
      }),
      e?.place ?? '',
      e?.body.trim() ?? '',
    ];
  });

  return '﻿' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
