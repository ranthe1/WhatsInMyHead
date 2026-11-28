import type { SQLiteDatabase } from 'expo-sqlite';

import { cleanMoods } from '@/constants/theme';
import {
  hasContent,
  type DayLogs,
  type Entry,
  type LogRow,
  type Tracker,
  type TrackerKind,
} from '@/lib/db-shared';

export * from '@/lib/db-shared';

/** On iOS/Android the store is SQLite. (Web uses db.web.ts with IndexedDB.) */
export type Db = SQLiteDatabase;

type EntryRow = {
  date: string;
  body: string;
  mood: number | null;
  moods: string | null;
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
  moods: cleanMoods(safeParseAny(r.moods)),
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

function safeParseAny(json: string | null): unknown {
  try {
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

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

export async function migrate(db: Db) {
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
  if (user_version < 4) {
    // Mood went from a 1–5 scale to a set of emoji options.
    await db.execAsync(`
      ALTER TABLE entries ADD COLUMN moods TEXT NOT NULL DEFAULT '[]';
      UPDATE entries SET moods = '["😁"]' WHERE mood IN (4, 5);
      UPDATE entries SET moods = '["😕"]' WHERE mood IN (1, 2);
      PRAGMA user_version = 4;
    `);
  }
}

// ---------- entries ----------

export async function getEntry(db: Db, date: string): Promise<Entry | null> {
  const row = await db.getFirstAsync<EntryRow>('SELECT * FROM entries WHERE date = ?', date);
  return row ? entryFromRow(row) : null;
}

export async function getAllEntries(db: Db): Promise<Entry[]> {
  const rows = await db.getAllAsync<EntryRow>('SELECT * FROM entries ORDER BY date DESC');
  return rows.map(entryFromRow).filter(hasContent);
}

export async function saveEntry(db: Db, e: Omit<Entry, 'createdAt' | 'updatedAt'>) {
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO entries (date, body, moods, place, lat, lon, photos, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       body = excluded.body, moods = excluded.moods, place = excluded.place,
       lat = excluded.lat, lon = excluded.lon, photos = excluded.photos, updated_at = excluded.updated_at`,
    e.date,
    e.body,
    JSON.stringify(e.moods),
    e.place,
    e.lat,
    e.lon,
    JSON.stringify(e.photos),
    now,
    now,
  );
}

export async function deleteEntry(db: Db, date: string) {
  await db.runAsync('DELETE FROM entries WHERE date = ?', date);
}

/** Dates that have a journal page, newest first. */
export async function getWrittenDates(db: Db): Promise<string[]> {
  return (await getAllEntries(db)).map((e) => e.date);
}

// ---------- trackers ----------

export async function getTrackers(db: Db, includeArchived = false): Promise<Tracker[]> {
  const rows = await db.getAllAsync<TrackerRow>(
    `SELECT id, name, icon, kind, unit, step, position, archived FROM trackers
     ${includeArchived ? '' : 'WHERE archived = 0'} ORDER BY position, id`,
  );
  return rows.map(trackerFromRow);
}

export async function addTracker(
  db: Db,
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
  db: Db,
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
export async function archiveTracker(db: Db, id: number) {
  await db.runAsync('UPDATE trackers SET archived = 1 WHERE id = ?', id);
}

/** Persist a new order (array of ids, top to bottom). */
export async function reorderTrackers(db: Db, ids: number[]) {
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < ids.length; i++) {
      await db.runAsync('UPDATE trackers SET position = ? WHERE id = ?', i, ids[i]);
    }
  });
}

export async function getLogs(db: Db, date: string): Promise<DayLogs> {
  const rows = await db.getAllAsync<LogRow>('SELECT * FROM tracker_logs WHERE date = ?', date);
  return Object.fromEntries(rows.map((r) => [r.tracker_id, r.value]));
}

export async function getLogsBetween(db: Db, from: string, to: string): Promise<LogRow[]> {
  return db.getAllAsync<LogRow>(
    'SELECT * FROM tracker_logs WHERE date >= ? AND date <= ? ORDER BY date',
    from,
    to,
  );
}

export async function getAllLogs(db: Db): Promise<LogRow[]> {
  return db.getAllAsync<LogRow>('SELECT * FROM tracker_logs ORDER BY date');
}

/** value null / 0 clears the log for that day. */
export async function setLog(db: Db, date: string, trackerId: number, value: number | null) {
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

// ---------- settings (small key/value store) ----------

export async function getSetting<T>(db: Db, key: string, fallback: T): Promise<T> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

export async function setSetting(db: Db, key: string, value: unknown) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value),
  );
}
