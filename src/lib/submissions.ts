import "server-only";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { KEY, backend, redis } from "./backend";
import { SUBMISSIONS_FILE, ensureDataDirs, withWriteLock, writeJsonAtomic } from "./storage";

export const LEAD_STATUSES = ["new", "contacted", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type Submission = {
  id: string;
  createdAt: string;
  status: LeadStatus;
  name: string;
  email: string;
  phone: string;
  business: string;
  web: string;
  suburb: string;
  state: string;
  industry: string;
  budget: string;
  need: string;
  promote: string;
  notes: string;
};

/* ------------------------------------------------------------------ */
/* File storage (a normal server)                                      */
/* ------------------------------------------------------------------ */

function readFile(): Submission[] {
  ensureDataDirs();
  if (!fs.existsSync(SUBMISSIONS_FILE)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(SUBMISSIONS_FILE, "utf8"));
    if (Array.isArray(parsed)) return parsed;
    throw new Error("not a list");
  } catch (err) {
    // Never let a corrupt file take the contact form down — but never let
    // the next write silently replace it either. Move it aside so every
    // existing lead is still recoverable by hand, then start a fresh list.
    const aside = SUBMISSIONS_FILE.replace(/\.json$/, `.corrupt-${Date.now()}.json`);
    try {
      fs.renameSync(SUBMISSIONS_FILE, aside);
      console.error(`[REC ODD] submissions.json was unreadable (${(err as Error).message}). Moved to ${aside}.`);
    } catch {
      /* already moved by a concurrent reader */
    }
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Cloud storage (a host with no disk)                                 */
/* ------------------------------------------------------------------ */

async function readCloud(): Promise<Submission[]> {
  try {
    const all = await redis().hgetall<Record<string, Submission | string>>(KEY.leads);
    if (!all) return [];
    return Object.values(all).map((v) => (typeof v === "string" ? (JSON.parse(v) as Submission) : v));
  } catch (err) {
    console.error("[REC ODD] Could not read leads:", (err as Error).message);
    return [];
  }
}

/* ------------------------------------------------------------------ */

/** Newest first. */
export async function listSubmissions(): Promise<Submission[]> {
  const all = backend() === "cloud" ? await readCloud() : readFile();
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addSubmission(
  input: Omit<Submission, "id" | "createdAt" | "status" | "notes">
): Promise<Submission> {
  const entry: Submission = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    status: "new",
    notes: "",
    ...input,
  };

  if (backend() === "cloud") {
    // One field per lead: two enquiries arriving together can't overwrite
    // each other, which a read-modify-write of one big list would risk.
    await redis().hset(KEY.leads, { [entry.id]: JSON.stringify(entry) });
    return entry;
  }

  return withWriteLock(() => {
    writeJsonAtomic(SUBMISSIONS_FILE, [...readFile(), entry]);
    return entry;
  });
}

export async function updateSubmission(
  id: string,
  patch: Partial<Pick<Submission, "status" | "notes">>
): Promise<boolean> {
  if (patch.status && !LEAD_STATUSES.includes(patch.status)) return false;

  if (backend() === "cloud") {
    try {
      const raw = await redis().hget<Submission | string>(KEY.leads, id);
      if (!raw) return false;
      const current = typeof raw === "string" ? (JSON.parse(raw) as Submission) : raw;
      await redis().hset(KEY.leads, { [id]: JSON.stringify({ ...current, ...patch }) });
      return true;
    } catch (err) {
      console.error("[REC ODD] Could not update lead:", (err as Error).message);
      return false;
    }
  }

  return withWriteLock(() => {
    const all = readFile();
    const i = all.findIndex((s) => s.id === id);
    if (i < 0) return false;
    all[i] = { ...all[i], ...patch };
    writeJsonAtomic(SUBMISSIONS_FILE, all);
    return true;
  });
}

export async function deleteSubmission(id: string): Promise<boolean> {
  if (backend() === "cloud") {
    try {
      return (await redis().hdel(KEY.leads, id)) > 0;
    } catch (err) {
      console.error("[REC ODD] Could not delete lead:", (err as Error).message);
      return false;
    }
  }

  return withWriteLock(() => {
    const all = readFile();
    const next = all.filter((s) => s.id !== id);
    if (next.length === all.length) return false;
    writeJsonAtomic(SUBMISSIONS_FILE, next);
    return true;
  });
}

const CSV_COLUMNS: (keyof Submission)[] = [
  "createdAt", "status", "name", "email", "phone", "business", "web",
  "suburb", "state", "industry", "budget", "need", "promote", "notes",
];

export function submissionsToCsv(rows: Submission[]): string {
  const cell = (v: string) => {
    // Neutralise spreadsheet formula injection, then quote.
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const head = CSV_COLUMNS.join(",");
  const body = rows.map((r) => CSV_COLUMNS.map((c) => cell(String(r[c] ?? ""))).join(","));
  // BOM so Excel opens UTF-8 (é, —) correctly.
  return "﻿" + [head, ...body].join("\r\n");
}
