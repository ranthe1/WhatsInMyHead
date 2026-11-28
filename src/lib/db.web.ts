/**
 * Web storage: the whole journal is a small in-memory snapshot, persisted to
 * IndexedDB after every change. Same exported API as db.ts (SQLite) so the
 * screens don't care which one they talk to.
 */
import { cleanMoods, moodsFromLegacy } from '@/constants/theme';
import {
  hasContent,
  type DayLogs,
  type Entry,
  type LogRow,
  type Tracker,
  type TrackerKind,
} from '@/lib/db-shared';
import { idbGet, idbPut } from '@/lib/idb';

export * from '@/lib/db-shared';

export type Snapshot = {
  version: 1;
  nextTrackerId: number;
  entries: Record<string, Entry>;
  trackers: Tracker[];
  /** date → tracker id → value */
  logs: Record<string, Record<string, number>>;
  settings: Record<string, unknown>;
};

export class Db {
  constructor(public data: Snapshot) {}
  private chain: Promise<void> = Promise.resolve();
  private listeners = new Set<() => void>();
  /** Called after every change (used by the automatic online backup). */
  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  /** Writes are queued so they land in order. */
  save(): Promise<void> {
    const copy = structuredClone(this.data);
    this.chain = this.chain.then(() => idbPut('kv', SNAPSHOT_KEY, copy)).catch(() => {});
    this.listeners.forEach((fn) => fn());
    return this.chain;
  }
}

/** True when nothing has been logged yet (a fresh install). */
export function isEmptyJournal(data: Snapshot): boolean {
  return Object.keys(data.entries).length === 0 && Object.keys(data.logs).length === 0;
}

const SNAPSHOT_KEY = 'snapshot';

export function emptySnapshot(): Snapshot {
  return {
    version: 1,
    nextTrackerId: 3,
    entries: {},
    trackers: [
      {
        id: 1,
        name: 'התאמנתי',
        icon: '🏃',
        kind: 'check',
        unit: null,
        step: 1,
        position: 0,
        archived: false,
      },
      {
        id: 2,
        name: 'ספרדית',
        icon: '🇪🇸',
        kind: 'number',
        unit: 'דק׳',
        step: 15,
        position: 1,
        archived: false,
      },
    ],
    logs: {},
    settings: {},
  };
}

export function isSnapshot(v: unknown): v is Snapshot {
  const s = v as Snapshot;
  return (
    !!s &&
    s.version === 1 &&
    typeof s.entries === 'object' &&
    Array.isArray(s.trackers) &&
    typeof s.logs === 'object'
  );
}

export async function openWebDb(): Promise<Db> {
  const stored = await idbGet<Snapshot>('kv', SNAPSHOT_KEY);
  const db = new Db(isSnapshot(stored) ? stored : emptySnapshot());
  if (!stored || upgradeMoods(db.data)) await db.save();
  return db;
}

/** Entries saved before moods became options have a numeric `mood`; convert them. Also used on restore. */
export function upgradeMoods(data: Snapshot): boolean {
  let changed = false;
  for (const e of Object.values(data.entries) as (Entry & { mood?: unknown })[]) {
    if (!Array.isArray(e.moods)) {
      e.moods = moodsFromLegacy(e.mood);
      changed = true;
    } else if (e.moods.length > 1 || cleanMoods(e.moods).length !== e.moods.length) {
      e.moods = cleanMoods(e.moods); // one mood per day
      changed = true;
    }
    if ('mood' in e) {
      delete e.mood;
      changed = true;
    }
  }
  return changed;
}

export const DB_NAME = 'whatsinmyhead';
export async function migrate() {}

// ---------- entries ----------

export async function getEntry(db: Db, date: string): Promise<Entry | null> {
  return db.data.entries[date] ?? null;
}

export async function getAllEntries(db: Db): Promise<Entry[]> {
  return Object.values(db.data.entries)
    .filter(hasContent)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function saveEntry(db: Db, e: Omit<Entry, 'createdAt' | 'updatedAt'>) {
  const now = Date.now();
  const prev = db.data.entries[e.date];
  db.data.entries[e.date] = {
    ...e,
    moods: [...e.moods],
    photos: [...e.photos],
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
  await db.save();
}

export async function deleteEntry(db: Db, date: string) {
  delete db.data.entries[date];
  await db.save();
}

export async function getWrittenDates(db: Db): Promise<string[]> {
  return (await getAllEntries(db)).map((e) => e.date);
}

// ---------- trackers ----------

const byOrder = (a: Tracker, b: Tracker) => a.position - b.position || a.id - b.id;

export async function getTrackers(db: Db, includeArchived = false): Promise<Tracker[]> {
  return db.data.trackers
    .filter((t) => includeArchived || !t.archived)
    .sort(byOrder)
    .map((t) => ({ ...t }));
}

export async function addTracker(
  db: Db,
  t: { name: string; icon: string; kind: TrackerKind; unit: string | null; step: number },
) {
  const position = Math.max(-1, ...db.data.trackers.map((x) => x.position)) + 1;
  db.data.trackers.push({
    id: db.data.nextTrackerId++,
    name: t.name,
    icon: t.icon,
    kind: t.kind,
    unit: t.kind === 'number' ? t.unit : null,
    step: t.kind === 'number' ? t.step : 1,
    position,
    archived: false,
  });
  await db.save();
}

export async function updateTracker(
  db: Db,
  id: number,
  patch: Partial<Pick<Tracker, 'name' | 'icon' | 'unit' | 'step'>>,
) {
  const t = db.data.trackers.find((x) => x.id === id);
  if (!t) return;
  Object.assign(t, patch);
  await db.save();
}

export async function archiveTracker(db: Db, id: number) {
  const t = db.data.trackers.find((x) => x.id === id);
  if (t) t.archived = true;
  await db.save();
}

export async function reorderTrackers(db: Db, ids: number[]) {
  ids.forEach((id, i) => {
    const t = db.data.trackers.find((x) => x.id === id);
    if (t) t.position = i;
  });
  await db.save();
}

export async function getLogs(db: Db, date: string): Promise<DayLogs> {
  const day = db.data.logs[date] ?? {};
  return Object.fromEntries(Object.entries(day).map(([k, v]) => [Number(k), v]));
}

export async function getAllLogs(db: Db): Promise<LogRow[]> {
  return Object.keys(db.data.logs)
    .sort()
    .flatMap((date) =>
      Object.entries(db.data.logs[date]).map(([id, value]) => ({ date, tracker_id: Number(id), value })),
    );
}

export async function getLogsBetween(db: Db, from: string, to: string): Promise<LogRow[]> {
  return (await getAllLogs(db)).filter((l) => l.date >= from && l.date <= to);
}

export async function setLog(db: Db, date: string, trackerId: number, value: number | null) {
  const day = (db.data.logs[date] ??= {});
  if (value == null || value <= 0) delete day[trackerId];
  else day[trackerId] = value;
  if (Object.keys(day).length === 0) delete db.data.logs[date];
  await db.save();
}

// ---------- settings ----------

export async function getSetting<T>(db: Db, key: string, fallback: T): Promise<T> {
  return key in db.data.settings ? (db.data.settings[key] as T) : fallback;
}

export async function setSetting(db: Db, key: string, value: unknown) {
  db.data.settings[key] = value;
  await db.save();
}
