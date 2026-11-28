/**
 * Automatic online backup to a file in a PRIVATE GitHub repo.
 *
 * A web app on iPhone can't run in the background or save files silently, so
 * instead the app backs itself up while it's open: a few seconds after any
 * change, and whenever it opens with unsaved changes. Every save is a commit,
 * so the repo keeps the whole history.
 *
 * Safety rules:
 *  - only private repos are accepted;
 *  - an empty journal (fresh install) never overwrites an existing backup —
 *    you're asked to restore it instead.
 *
 * The repo name and token are stored on this device only (IndexedDB, outside
 * the journal snapshot), so they're never written into a backup file.
 */
import { backupDate, makeBackup, restoreFromText } from '@/lib/backup.web';
import { isEmptyJournal, type Db } from '@/lib/db.web';
import { idbDelete, idbGet, idbPut } from '@/lib/idb';

export const cloudBackupSupported = true;

const CONFIG_KEY = 'github-backup';
const API = 'https://api.github.com';
const FILE = 'whatsinmyhead-backup.json';
const DEBOUNCE_MS = 15_000;

type Config = {
  repo: string; // "owner/name"
  token: string;
  sha?: string; // current file version on GitHub
  lastHash?: string; // what we last uploaded
  lastSuccess?: number;
};

export type CloudStatus =
  | { state: 'off' }
  | { state: 'idle' | 'saving'; repo: string; lastSuccess?: number }
  | { state: 'error'; repo: string; lastSuccess?: number; message: string };

// ---------- tiny status store for the UI ----------

let status: CloudStatus = { state: 'off' };
const subs = new Set<() => void>();
function setStatus(s: CloudStatus) {
  status = s;
  subs.forEach((fn) => fn());
}
export function subscribeCloud(fn: () => void) {
  subs.add(fn);
  return () => subs.delete(fn);
}
export function getCloudStatus() {
  return status;
}

// ---------- GitHub API ----------

class GitHubError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function gh(cfg: Pick<Config, 'token'>, path: string, init: RequestInit = {}, accept?: string) {
  const res = await fetch(API + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: accept ?? 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (!res.ok) throw new GitHubError(res.status, await res.text().catch(() => ''));
  return res;
}

function friendly(e: unknown): string {
  if (e instanceof GitHubError) {
    if (e.status === 401) return 'הטוקן לא תקף או שפג תוקפו. צור טוקן חדש.';
    if (e.status === 403) return 'לטוקן אין הרשאת כתיבה למאגר הזה.';
    if (e.status === 404) return 'המאגר לא נמצא, או שלטוקן אין גישה אליו.';
    return `GitHub החזיר שגיאה (${e.status}).`;
  }
  return 'אין חיבור לאינטרנט כרגע. ננסה שוב בפעם הבאה.';
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16) + ':' + text.length;
}

/** What the backup contains, minus the timestamp (so unchanged data isn't re-uploaded). */
function contentHash(db: Db, photosKey: string) {
  return hash(JSON.stringify(db.data) + '|' + photosKey);
}

async function remoteFile(cfg: Config): Promise<{ sha: string } | null> {
  try {
    const res = await gh(cfg, `/repos/${cfg.repo}/contents/${FILE}`);
    const j = await res.json();
    return { sha: j.sha };
  } catch (e) {
    if (e instanceof GitHubError && e.status === 404) return null;
    throw e;
  }
}

async function downloadBackup(cfg: Config): Promise<string | null> {
  try {
    const res = await gh(cfg, `/repos/${cfg.repo}/contents/${FILE}`, {}, 'application/vnd.github.raw+json');
    return await res.text();
  } catch (e) {
    if (e instanceof GitHubError && e.status === 404) return null;
    throw e;
  }
}

// ---------- config ----------

let cfg: Config | null = null;
let dbRef: Db | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> | null = null;

async function saveConfig() {
  if (cfg) await idbPut('kv', CONFIG_KEY, cfg);
}

function idle() {
  if (cfg) setStatus({ state: 'idle', repo: cfg.repo, lastSuccess: cfg.lastSuccess });
}

/**
 * Checks the repo and token. Returns the date of an existing backup in that
 * repo (so the UI can offer to restore it), or null if there's none yet.
 */
export async function connect(
  repoInput: string,
  token: string,
): Promise<{ ok: true; existingBackup: string | null } | { ok: false; message: string }> {
  const repo = repoInput
    .trim()
    .replace(/^https?:\/\/github\.com\//, '')
    .replace(/\.git$/, '')
    .replace(/\/$/, '');
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return { ok: false, message: 'שם המאגר צריך להיות בצורה user/repo.' };
  const t = token.trim();
  try {
    const info = await (await gh({ token: t }, `/repos/${repo}`)).json();
    if (!info.private) {
      return {
        ok: false,
        message: 'המאגר הזה ציבורי. הגיבוי חייב להיות במאגר פרטי, כדי שאף אחד לא יקרא את היומן.',
      };
    }
    if (info.permissions && !info.permissions.push) {
      return { ok: false, message: 'לטוקן אין הרשאת כתיבה למאגר הזה.' };
    }
    const next: Config = { repo, token: t };
    const text = await downloadBackup(next);
    const remote = text ? await remoteFile(next) : null;
    next.sha = remote?.sha;
    cfg = next;
    await saveConfig();
    idle();
    return { ok: true, existingBackup: text ? (backupDate(text) ?? '') : null };
  } catch (e) {
    return { ok: false, message: friendly(e) };
  }
}

export async function disconnect() {
  if (timer) clearTimeout(timer);
  cfg = null;
  await idbDelete('kv', CONFIG_KEY);
  setStatus({ state: 'off' });
}

/** Restores the journal from the GitHub backup (replaces this device's data, then reloads). */
export async function restoreFromCloud(): Promise<'restored' | 'none' | 'invalid' | { error: string }> {
  if (!cfg) return 'none';
  try {
    const text = await downloadBackup(cfg);
    if (!text) return 'none';
    return await restoreFromText(text);
  } catch (e) {
    return { error: friendly(e) };
  }
}

// ---------- backing up ----------

export async function backupNow(force = false): Promise<void> {
  if (!cfg || !dbRef) return;
  if (running) return running;
  const db = dbRef;
  running = (async () => {
    const c = cfg!;
    try {
      const full = await makeBackup(db);
      const photosKey = String(full.length); // photos change → size changes
      const h = contentHash(db, photosKey);
      if (!force && h === c.lastHash) return idle();

      // Never let a fresh, empty app overwrite an existing backup.
      if (isEmptyJournal(db.data) && (c.sha || (await remoteFile(c)))) return idle();

      setStatus({ state: 'saving', repo: c.repo, lastSuccess: c.lastSuccess });
      const put = (sha?: string) =>
        gh(c, `/repos/${c.repo}/contents/${FILE}`, {
          method: 'PUT',
          body: JSON.stringify({
            message: `גיבוי ${new Date().toLocaleString('he-IL')}`,
            content: toBase64(full),
            ...(sha ? { sha } : {}),
          }),
        });
      let res: Response;
      try {
        res = await put(c.sha);
      } catch (e) {
        // File changed elsewhere (or our sha is stale): fetch the current version and retry once.
        if (e instanceof GitHubError && (e.status === 409 || e.status === 422)) {
          res = await put((await remoteFile(c))?.sha);
        } else throw e;
      }
      const j = await res.json();
      c.sha = j.content?.sha;
      c.lastHash = h;
      c.lastSuccess = Date.now();
      await saveConfig();
      idle();
    } catch (e) {
      setStatus({ state: 'error', repo: c.repo, lastSuccess: c.lastSuccess, message: friendly(e) });
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

function schedule() {
  if (!cfg) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => backupNow(), DEBOUNCE_MS);
}

/** Called once when the app starts. */
export async function startCloudBackup(db: Db) {
  dbRef = db;
  const stored = await idbGet<Config>('kv', CONFIG_KEY);
  if (stored?.repo && stored.token) {
    cfg = stored;
    idle();
    setTimeout(() => backupNow(), 3000); // catch up on anything unsaved
  }
  db.onChange(schedule);
  // Leaving the app: save right away instead of waiting for the timer.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && timer) {
      clearTimeout(timer);
      timer = null;
      backupNow();
    }
  });
}
