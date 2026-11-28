import type { SQLiteDatabase } from 'expo-sqlite';

import type { Mood } from '@/constants/theme';

// ---------- types ----------

export type Entry = {
  date: string; // YYYY-MM-DD
  body: string;
  mood: Mood | null;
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

type EntryRow = {
  date: string;
  body: string;
  mood: number | null;
  place: string | null;
  lat: number | null;
  lon: number | null;
  photos: string;
  created_at: number;
  updated_at: number;
};

type TrackerRow = Omit<Tracker, 'archived' | 'kind'> & { archived: number; kind: string };

const entryFromRow = (r: EntryRow): Entry => ({
  date: r.date,
  body: r.body,
  mood: (r.mood as Mood | null) ?? null,
  place: r.place,
  lat: r.lat,
  lon: r.lon,
  photos: safeParse(r.photos),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const trackerFromRow = (r: TrackerRow): Tracker => ({
  ...r,
  kind: r.kind === 'number' ? 'number' : 'check',
  archived: !!r.archived,
});

function safeParse(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

// ---------- schema ----------

export const DB_NAME = 'daybook.db';

export async function migrate(db: SQLiteDatabase) {
  const { user_version } = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version')) ?? {
    user_version: 0,
  };
  if (user_version < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS entries (
        date TEXT PRIMARY KEY NOT NULL,
        body TEXT NOT NULL DEFAULT '',
        mood INTEGER,
        prompt TEXT,
        place TEXT,
        lat REAL,
        lon REAL,
        photos TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      PRAGMA user_version = 1;
    `);
  }
  if (user_version < 2) {
    const now = Date.now();
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS trackers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        icon TEXT NOT NULL DEFAULT '',
        kind TEXT NOT NULL,
        unit TEXT,
        step REAL NOT NULL DEFAULT 1,
        position INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tracker_logs (
        date TEXT NOT NULL,
        tracker_id INTEGER NOT NULL,
        value REAL NOT NULL,
        PRIMARY KEY (date, tracker_id)
      );
      INSERT INTO trackers (name, icon, kind, unit, step, position, created_at)
        VALUES ('התאמנתי', '🏃', 'check', NULL, 1, 0, ${now});
      INSERT INTO trackers (name, icon, kind, unit, step, position, created_at)
        VALUES ('ספרדית', '🇪🇸', 'number', 'דק׳', 15, 1, ${now});
      PRAGMA user_version = 2;
    `);
  }
  if (user_version < 3) {
    // The app went Hebrew: rename the original English starter trackers.
    await db.execAsync(`
      UPDATE trackers SET name = 'התאמנתי' WHERE name = 'Worked out';
      UPDATE trackers SET name = 'ספרדית' WHERE name = 'Spanish';
      UPDATE trackers SET unit = 'דק׳' WHERE unit = 'min';
      PRAGMA user_version = 3;
    `);
  }
}

// ---------- entries ----------

/** A journal page counts as "written" if it has any content at all. */
export function hasContent(e: Pick<Entry, 'body' | 'mood' | 'photos'> | null | undefined): boolean {
  return !!e && (e.body.trim().length > 0 || e.mood != null || e.photos.length > 0);
}

export async function getEntry(db: SQLiteDatabase, date: string): Promise<Entry | null> {
  const row = await db.getFirstAsync<EntryRow>('SELECT * FROM entries WHERE date = ?', date);
  return row ? entryFromRow(row) : null;
}

export async function getAllEntries(db: SQLiteDatabase): Promise<Entry[]> {
  const rows = await db.getAllAsync<EntryRow>('SELECT * FROM entries ORDER BY date DESC');
  return rows.map(entryFromRow).filter(hasContent);
}

export async function saveEntry(db: SQLiteDatabase, e: Omit<Entry, 'createdAt' | 'updatedAt'>) {
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO entries (date, body, mood, place, lat, lon, photos, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       body = excluded.body, mood = excluded.mood, place = excluded.place,
       lat = excluded.lat, lon = excluded.lon, photos = excluded.photos, updated_at = excluded.updated_at`,
    e.date,
    e.body,
    e.mood,
    e.place,
    e.lat,
    e.lon,
    JSON.stringify(e.photos),
    now,
    now,
  );
}

export async function deleteEntry(db: SQLiteDatabase, date: string) {
  await db.runAsync('DELETE FROM entries WHERE date = ?', date);
}

/** Dates that have a journal page, newest first. */
export async function getWrittenDates(db: SQLiteDatabase): Promise<string[]> {
  return (await getAllEntries(db)).map((e) => e.date);
}

// ---------- trackers ----------

export async function getTrackers(db: SQLiteDatabase, includeArchived = false): Promise<Tracker[]> {
  const rows = await db.getAllAsync<TrackerRow>(
    `SELECT id, name, icon, kind, unit, step, position, archived FROM trackers
     ${includeArchived ? '' : 'WHERE archived = 0'} ORDER BY position, id`,
  );
  return rows.map(trackerFromRow);
}

export async function addTracker(
  db: SQLiteDatabase,
  t: { name: string; icon: string; kind: TrackerKind; unit: string | null; step: number },
) {
  const max = await db.getFirstAsync<{ p: number | null }>('SELECT MAX(position) AS p FROM trackers');
  await db.runAsync(
    'INSERT INTO trackers (name, icon, kind, unit, step, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    t.name,
    t.icon,
    t.kind,
    t.kind === 'number' ? t.unit : null,
    t.kind === 'number' ? t.step : 1,
    (max?.p ?? -1) + 1,
    Date.now(),
  );
}

export async function updateTracker(
  db: SQLiteDatabase,
  id: number,
  patch: Partial<Pick<Tracker, 'name' | 'icon' | 'unit' | 'step'>>,
) {
  const sets = Object.keys(patch).map((k) => `${k} = ?`);
  if (!sets.length) return;
  await db.runAsync(
    `UPDATE trackers SET ${sets.join(', ')} WHERE id = ?`,
    ...(Object.values(patch) as (string | number | null)[]),
    id,
  );
}

/** Removing a tracker hides it but keeps its history. */
export async function archiveTracker(db: SQLiteDatabase, id: number) {
  await db.runAsync('UPDATE trackers SET archived = 1 WHERE id = ?', id);
}

/** Persist a new order (array of ids, top to bottom). */
export async function reorderTrackers(db: SQLiteDatabase, ids: number[]) {
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < ids.length; i++) {
      await db.runAsync('UPDATE trackers SET position = ? WHERE id = ?', i, ids[i]);
    }
  });
}

export async function getLogs(db: SQLiteDatabase, date: string): Promise<DayLogs> {
  const rows = await db.getAllAsync<LogRow>('SELECT * FROM tracker_logs WHERE date = ?', date);
  return Object.fromEntries(rows.map((r) => [r.tracker_id, r.value]));
}

export async function getLogsBetween(db: SQLiteDatabase, from: string, to: string): Promise<LogRow[]> {
  return db.getAllAsync<LogRow>(
    'SELECT * FROM tracker_logs WHERE date >= ? AND date <= ? ORDER BY date',
    from,
    to,
  );
}

export async function getAllLogs(db: SQLiteDatabase): Promise<LogRow[]> {
  return db.getAllAsync<LogRow>('SELECT * FROM tracker_logs ORDER BY date');
}

/** value null / 0 clears the log for that day. */
export async function setLog(db: SQLiteDatabase, date: string, trackerId: number, value: number | null) {
  if (value == null || value <= 0) {
    await db.runAsync('DELETE FROM tracker_logs WHERE date = ? AND tracker_id = ?', date, trackerId);
  } else {
    await db.runAsync(
      `INSERT INTO tracker_logs (date, tracker_id, value) VALUES (?, ?, ?)
       ON CONFLICT(date, tracker_id) DO UPDATE SET value = excluded.value`,
      date,
      trackerId,
      value,
    );
  }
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

// ---------- settings (small key/value store) ----------

export async function getSetting<T>(db: SQLiteDatabase, key: string, fallback: T): Promise<T> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

export async function setSetting(db: SQLiteDatabase, key: string, value: unknown) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value),
  );
}
