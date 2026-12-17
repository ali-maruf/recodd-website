import "server-only";
import fs from "node:fs";
import path from "node:path";

/**
 * Everything the admin panel writes lives under DATA_DIR:
 *
 *   data/content.json      live site copy (seeded from content/content.json)
 *   data/submissions.json  enquiry form leads
 *   data/uploads/          uploaded video, posters, portraits, captions
 *   data/backups/          a copy of content.json before every save
 *
 * Point DATA_DIR at a mounted volume in production so it survives deploys.
 */
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), "data"));
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
export const BACKUPS_DIR = path.join(DATA_DIR, "backups");
export const CONTENT_FILE = path.join(DATA_DIR, "content.json");
export const SUBMISSIONS_FILE = path.join(DATA_DIR, "submissions.json");
export const SEED_FILE = path.join(process.cwd(), "content", "content.json");

let ensured = false;
let writable: boolean | null = null;

/**
 * Create the data folders. Never throws: a read-only or unwritable disk
 * must not take the public site down — it degrades to serving the copy
 * shipped in the repo, and the admin says so.
 */
export function ensureDataDirs() {
  if (ensured) return;
  try {
    for (const dir of [DATA_DIR, UPLOADS_DIR, BACKUPS_DIR]) fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(DATA_DIR, fs.constants.W_OK);
    writable = true;
  } catch (err) {
    writable = false;
    console.error(
      `[REC ODD] DATA_DIR (${DATA_DIR}) is not writable: ${(err as Error).message}. ` +
        "Admin edits, uploads and enquiries cannot be saved. See README → Hosting the admin."
    );
  }
  ensured = true;
}

/** Whether admin changes can actually be saved on this host. */
export function isDataWritable(): boolean {
  ensureDataDirs();
  return writable === true;
}

/** Write-then-rename, so a crash mid-write never leaves half a JSON file. */
export function writeJsonAtomic(file: string, value: unknown) {
  ensureDataDirs();
  if (writable === false) throw new Error(`DATA_DIR is not writable (${DATA_DIR})`);
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), "utf8");
  fs.renameSync(tmp, file);
}

/**
 * Serialise writes within this process. Two leads arriving together must
 * not read the same array and each drop the other's entry.
 */
let queue: Promise<unknown> = Promise.resolve();
export function withWriteLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}
