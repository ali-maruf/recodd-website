import "server-only";
import fs from "node:fs";
import path from "node:path";
import { cache as reactCache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import seed from "@content/content.json";
import type { Content, Project } from "./content-types";
import { KEY, backend, redis } from "./backend";
import { isPublished } from "./work";
import {
  BACKUPS_DIR,
  CONTENT_FILE,
  ensureDataDirs,
  isDataWritable,
  withWriteLock,
  writeJsonAtomic,
} from "./storage";

export type { Content, Project, Reel, PricingTier, TeamMember } from "./content-types";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

const isObj = (v: unknown): v is Record<string, Json> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Fill anything missing from `data` with the seed's value. When the code
 * gains a new field, sites edited before that change pick up the default
 * instead of crashing on undefined. Array items are merged against the
 * seed's first item, so e.g. old reels gain `youtubeUrl: ""`.
 */
function mergeDefaults(template: Json, data: Json | undefined): Json {
  if (data === undefined) return structuredClone(template);
  if (Array.isArray(template)) {
    if (!Array.isArray(data)) return structuredClone(template);
    const itemTemplate = template[0];
    return itemTemplate === undefined ? data : data.map((item) => mergeDefaults(itemTemplate, item));
  }
  if (isObj(template)) {
    if (!isObj(data)) return structuredClone(template);
    const out: Record<string, Json> = { ...data };
    for (const key of Object.keys(template)) out[key] = mergeDefaults(template[key], data[key]);
    return out;
  }
  // Leaf: `null` in the seed means "string or null", so accept either.
  if (template === null) return data;
  return typeof data === typeof template || data === null ? data : template;
}

/**
 * Rewrites that must reach sites which have already been edited.
 *
 * Saved copy normally wins over the code, so a deploy that rewrites the
 * wording (e.g. the move to websites-first) would never show up. Each entry
 * in the seed's `copyVersions` names a section (or a dotted field path)
 * and a number; when the saved copy carries an older number for it, that
 * section is served from the seed instead. The saved copy itself is left
 * untouched until the next admin save, and that save snapshots it to
 * History first — so nothing is lost. Bump a number to push a rewrite.
 */
function applyCopyVersions(raw: Json): Json {
  if (!isObj(raw)) return raw;
  const shipped = (seed as unknown as { copyVersions?: Record<string, number> }).copyVersions ?? {};
  const saved = isObj(raw.copyVersions) ? (raw.copyVersions as Record<string, Json>) : {};
  const out: Record<string, Json> = { ...raw };
  for (const [path, version] of Object.entries(shipped)) {
    if (saved[path] === version) continue;
    const keys = path.split(".");
    let from: Json | undefined = seed as unknown as Json;
    for (const k of keys) from = isObj(from) ? from[k] : undefined;
    if (from === undefined) continue;
    // Copy-on-write down the path so the cached raw object is never mutated.
    let node = out;
    for (const k of keys.slice(0, -1)) {
      const next: Record<string, Json> = isObj(node[k]) ? { ...(node[k] as Record<string, Json>) } : {};
      node[k] = next;
      node = next;
    }
    node[keys[keys.length - 1]] = structuredClone(from);
  }
  out.copyVersions = structuredClone(shipped);
  return out;
}

/**
 * Published projects that ship in the code reach a site whose work list has
 * already been saved. Each is added once, after the saved ones, when no
 * saved project has its slug; nothing saved is changed or reordered. To
 * take one down, untick Published in the admin rather than deleting it,
 * because a deleted one has no slug left to match and would come back.
 */
function addShippedProjects(raw: Json): Json {
  if (!isObj(raw) || !isObj(raw.work) || !Array.isArray(raw.work.projects)) return raw;
  const saved = raw.work.projects;
  const slugs = new Set(saved.map((p) => (isObj(p) ? p.slug : undefined)));
  const missing = seed.work.projects.filter((p) => p.published && !slugs.has(p.slug)) as unknown as Json[];
  if (missing.length === 0) return raw;
  return { ...raw, work: { ...raw.work, projects: [...saved, ...structuredClone(missing)] } };
}

const withDefaults = (raw: Json): Content =>
  mergeDefaults(seed as unknown as Json, addShippedProjects(applyCopyVersions(raw))) as unknown as Content;

/* ------------------------------------------------------------------ */
/* Reading                                                             */
/* ------------------------------------------------------------------ */

let fileCache: { mtimeMs: number; data: Content } | null = null;

function seedIfMissing() {
  ensureDataDirs();
  if (fs.existsSync(CONTENT_FILE)) return;
  try {
    writeJsonAtomic(CONTENT_FILE, seed);
  } catch {
    /* read-only host: readFromFiles() falls back to the seed below */
  }
}

function readFromFiles(): Content {
  seedIfMissing();
  if (!fs.existsSync(CONTENT_FILE)) {
    // Nothing saved and nothing writable: serve the copy from the repo.
    return withDefaults(seed as unknown as Json);
  }
  const { mtimeMs } = fs.statSync(CONTENT_FILE);
  if (fileCache && fileCache.mtimeMs === mtimeMs) return fileCache.data;

  let raw: Json;
  try {
    raw = JSON.parse(fs.readFileSync(CONTENT_FILE, "utf8")) as Json;
  } catch (err) {
    // A damaged content.json must not take the whole site down. Serve the
    // newest readable backup (or the seed) and leave the file untouched so
    // it can be inspected; the next admin save replaces it.
    console.error(`[REC ODD] content.json is unreadable (${(err as Error).message}); serving last good version.`);
    raw = lastGoodFileBackup() ?? (seed as unknown as Json);
  }
  const data = withDefaults(raw);
  fileCache = { mtimeMs, data };
  return data;
}

async function readFromCloud(): Promise<Content> {
  try {
    // Upstash returns parsed JSON for values stored as JSON.
    const raw = await redis().get<Json>(KEY.content);
    if (raw) return withDefaults(raw);
  } catch (err) {
    // Database hiccup: serve the copy shipped in the repo rather than 500.
    console.error("[REC ODD] Could not read content from the database:", (err as Error).message);
  }
  return withDefaults(seed as unknown as Json);
}

/** Invalidated on every save; see saveContent(). */
export const CONTENT_TAG = "recodd-content";

/**
 * Database reads are wrapped in a cache boundary for two reasons: pages
 * built as static must not become dynamic because the database client sends
 * `no-store` (Next errors out when that happens at runtime), and the public
 * site should read the database once per publish rather than once per
 * visitor.
 */
const readCloudCached = unstable_cache(async () => readFromCloud(), ["recodd-content"], {
  tags: [CONTENT_TAG],
});

/**
 * The live site content.
 *
 * Deduplicated per request by React's cache(), so a page that reads it in
 * ten components still makes one database call.
 */
export const getContent = reactCache(async (): Promise<Content> =>
  backend() === "cloud" ? readCloudCached() : readFromFiles()
);

function lastGoodFileBackup(): Json | null {
  for (const b of listFileBackups()) {
    try {
      return JSON.parse(fs.readFileSync(path.join(BACKUPS_DIR, b.name), "utf8")) as Json;
    } catch {
      /* try the next one */
    }
  }
  return null;
}

/** A published project, by slug. Unpublished ones do not exist publicly. */
export async function getProject(slug: string): Promise<Project | undefined> {
  return (await getContent()).work.projects.find((p) => p.slug === slug && isPublished(p));
}

/** Any project, published or not. For the signed-in preview only. */
export async function getProjectDraft(slug: string): Promise<Project | undefined> {
  return (await getContent()).work.projects.find((p) => p.slug === slug);
}

export async function getProjectSlugs(): Promise<string[]> {
  return (await getContent()).work.projects.filter(isPublished).map((p) => p.slug);
}

export async function getContentUpdatedAt(): Promise<Date | null> {
  if (backend() === "cloud") {
    try {
      const iso = await redis().get<string>(KEY.contentUpdatedAt);
      return iso ? new Date(iso) : null;
    } catch {
      return null;
    }
  }
  try {
    return fs.statSync(CONTENT_FILE).mtime;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/** Walk the seed; every key it has must exist in `data` with the same type. */
function shapeErrors(template: Json, data: Json, at: string, out: string[]) {
  if (out.length > 20) return;
  if (template === null) {
    if (data !== null && typeof data !== "string") out.push(`${at} must be text or empty`);
    return;
  }
  if (Array.isArray(template)) {
    if (!Array.isArray(data)) return void out.push(`${at} must be a list`);
    if (template[0] !== undefined) data.forEach((item, i) => shapeErrors(template[0], item, `${at}[${i}]`, out));
    return;
  }
  if (isObj(template)) {
    if (!isObj(data)) return void out.push(`${at} must be a group of fields`);
    for (const key of Object.keys(template)) {
      if (!(key in data)) out.push(`${at}.${key} is missing`);
      else shapeErrors(template[key], data[key], `${at}.${key}`, out);
    }
    return;
  }
  if (typeof data !== typeof template) {
    out.push(`${at} must be ${typeof template === "number" ? "a number" : typeof template}`);
  } else if (typeof data === "number" && !Number.isFinite(data)) {
    out.push(`${at} must be a real number`);
  }
}

export function validateContent(data: unknown): string[] {
  const errors: string[] = [];
  shapeErrors(seed as unknown as Json, data as Json, "content", errors);
  if (errors.length) return errors;

  // Rules the shape alone cannot express.
  const c = data as Content;
  const slugs = new Set<string>();
  c.work.projects.forEach((p, i) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)) {
      errors.push(`Project ${i + 1} (${p.client || "untitled"}): URL slug must be lowercase letters, numbers and dashes`);
    } else if (p.slug === "preview") {
      errors.push(`Project ${i + 1}: "preview" is reserved, choose another URL slug`);
    } else if (slugs.has(p.slug)) {
      errors.push(`Project ${i + 1}: URL slug "${p.slug}" is already used`);
    }
    slugs.add(p.slug);
  });
  return errors.map((e) => e.replace(/^content\./, ""));
}

/* ------------------------------------------------------------------ */
/* Saving + backups                                                    */
/* ------------------------------------------------------------------ */

const MAX_BACKUPS = 30;

function stamp(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export type Backup = { name: string; createdAt: string; size: number };

export async function saveContent(next: unknown): Promise<{ ok: true } | { ok: false; errors: string[] }> {
  const errors = validateContent(next);
  if (errors.length) return { ok: false, errors };

  if (backend() === "cloud") {
    try {
      const previous = await redis().get<Json>(KEY.content);
      const r = redis();
      if (previous) {
        // Snapshot the version being replaced, newest first, keep 30.
        await r.lpush(
          KEY.backups,
          JSON.stringify({ name: `content-${stamp()}`, createdAt: new Date().toISOString(), json: previous })
        );
        await r.ltrim(KEY.backups, 0, MAX_BACKUPS - 1);
      }
      await r.set(KEY.content, JSON.stringify(next));
      await r.set(KEY.contentUpdatedAt, new Date().toISOString());
      // Drop the cached copy so the site picks the new version up.
      revalidateTag(CONTENT_TAG);
      return { ok: true };
    } catch (err) {
      console.error("[REC ODD] Could not save content:", err);
      return { ok: false, errors: [`Could not save to the database: ${(err as Error).message}`] };
    }
  }

  if (!isDataWritable()) {
    return { ok: false, errors: ["This server can't save changes: the data folder is read-only. See README → Hosting the admin."] };
  }

  await withWriteLock(() => {
    seedIfMissing();
    // Only snapshot a readable file — a corrupt one would poison History.
    try {
      JSON.parse(fs.readFileSync(CONTENT_FILE, "utf8"));
      fs.copyFileSync(CONTENT_FILE, path.join(BACKUPS_DIR, `content-${stamp()}-${Math.random().toString(36).slice(2, 6)}.json`));
    } catch {
      /* nothing worth keeping */
    }
    writeJsonAtomic(CONTENT_FILE, next);
    fileCache = null;
    pruneFileBackups();
  });
  return { ok: true };
}

function listFileBackups(): Backup[] {
  ensureDataDirs();
  if (!fs.existsSync(BACKUPS_DIR)) return [];
  return fs
    .readdirSync(BACKUPS_DIR)
    .filter((f) => /^content-[\w-]+\.json$/.test(f))
    .map((name) => {
      const st = fs.statSync(path.join(BACKUPS_DIR, name));
      return { name, createdAt: st.mtime.toISOString(), size: st.size };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function pruneFileBackups() {
  for (const b of listFileBackups().slice(MAX_BACKUPS)) {
    fs.rmSync(path.join(BACKUPS_DIR, b.name), { force: true });
  }
}

type CloudBackup = { name: string; createdAt: string; json: Json };

async function readCloudBackups(): Promise<CloudBackup[]> {
  try {
    const rows = await redis().lrange<CloudBackup | string>(KEY.backups, 0, MAX_BACKUPS - 1);
    return rows.map((r) => (typeof r === "string" ? (JSON.parse(r) as CloudBackup) : r));
  } catch (err) {
    console.error("[REC ODD] Could not read save history:", (err as Error).message);
    return [];
  }
}

export async function listBackups(): Promise<Backup[]> {
  if (backend() === "cloud") {
    const rows = await readCloudBackups();
    return rows.map((b) => ({ name: b.name, createdAt: b.createdAt, size: JSON.stringify(b.json).length }));
  }
  return listFileBackups();
}

export async function restoreBackup(name: string) {
  if (backend() === "cloud") {
    const match = (await readCloudBackups()).find((b) => b.name === name);
    if (!match) return { ok: false as const, errors: ["That version is no longer in the history"] };
    return saveContent(withDefaults(match.json));
  }

  if (!/^content-[\w-]+\.json$/.test(name)) return { ok: false as const, errors: ["Unknown backup"] };
  const file = path.join(BACKUPS_DIR, name);
  if (!fs.existsSync(file)) return { ok: false as const, errors: ["That backup no longer exists"] };
  return saveContent(withDefaults(JSON.parse(fs.readFileSync(file, "utf8"))));
}
