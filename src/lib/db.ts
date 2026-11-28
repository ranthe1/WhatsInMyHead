import type { SQLiteDatabase } from 'expo-sqlite';

import type { Mood } from '@/constants/theme';

export type Entry = {
  date: string; // YYYY-MM-DD
  body: string;
  mood: Mood | null;
  prompt: string | null;
  place: string | null;
  lat: number | null;
  lon: number | null;
  photos: string[]; // file names inside the photos directory
  createdAt: number;
  updatedAt: number;
};

type Row = {
  date: string;
  body: string;
  mood: number | null;
  prompt: string | null;
  place: string | null;
  lat: number | null;
  lon: number | null;
  photos: string;
  created_at: number;
  updated_at: number;
};

const fromRow = (r: Row): Entry => ({
  date: r.date,
  body: r.body,
  mood: (r.mood as Mood | null) ?? null,
  prompt: r.prompt,
  place: r.place,
  lat: r.lat,
  lon: r.lon,
  photos: safeParse(r.photos),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

function safeParse(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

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
}

/** An entry counts as "written" if it has any content at all. */
export function hasContent(e: Pick<Entry, 'body' | 'mood' | 'photos'> | null | undefined): boolean {
  return !!e && (e.body.trim().length > 0 || e.mood != null || e.photos.length > 0);
}

export async function getEntry(db: SQLiteDatabase, date: string): Promise<Entry | null> {
  const row = await db.getFirstAsync<Row>('SELECT * FROM entries WHERE date = ?', date);
  return row ? fromRow(row) : null;
}

export async function getEntriesBetween(db: SQLiteDatabase, from: string, to: string): Promise<Entry[]> {
  const rows = await db.getAllAsync<Row>(
    'SELECT * FROM entries WHERE date >= ? AND date <= ? ORDER BY date DESC',
    from,
    to,
  );
  return rows.map(fromRow).filter(hasContent);
}

export async function getAllEntries(db: SQLiteDatabase): Promise<Entry[]> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM entries ORDER BY date DESC');
  return rows.map(fromRow).filter(hasContent);
}

export async function saveEntry(db: SQLiteDatabase, e: Omit<Entry, 'createdAt' | 'updatedAt'>) {
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO entries (date, body, mood, prompt, place, lat, lon, photos, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       body = excluded.body, mood = excluded.mood, prompt = excluded.prompt, place = excluded.place,
       lat = excluded.lat, lon = excluded.lon, photos = excluded.photos, updated_at = excluded.updated_at`,
    e.date,
    e.body,
    e.mood,
    e.prompt,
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

/** All dates that have something written, newest first. */
export async function getWrittenDates(db: SQLiteDatabase): Promise<string[]> {
  return (await getAllEntries(db)).map((e) => e.date);
}

// ---- settings (small key/value store) ----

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
