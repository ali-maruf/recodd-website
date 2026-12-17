"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE, SESSION_TTL_MS, adminConfigured, checkPassword, createSessionToken } from "@/lib/auth";
import { clientIp, rateLimit, requireAdmin } from "@/lib/admin";
import seed from "@content/content.json";
import { getContent, restoreBackup, saveContent } from "@/lib/content";
import { deleteMedia, listMedia, type MediaFile } from "@/lib/media";
import { LEAD_STATUSES, deleteSubmission, updateSubmission, type LeadStatus } from "@/lib/submissions";

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export type LoginState = { error: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!adminConfigured()) {
    return { error: "No admin password is set. Add ADMIN_PASSWORD to .env.local and restart the server." };
  }
  // Eight tries per IP per 15 minutes, plus a global cap: the IP comes from
  // X-Forwarded-For, which a client can forge on a host without a proxy, so
  // the per-IP limit alone could be dodged by rotating the header.
  const window15 = 15 * 60 * 1000;
  if (!rateLimit("login:global", 40, window15) || !rateLimit(`login:${await clientIp()}`, 8, window15)) {
    return { error: "Too many attempts. Wait 15 minutes and try again." };
  }

  const password = String(formData.get("password") ?? "");
  if (!(await checkPassword(password))) return { error: "Wrong password." };

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });

  // Only ever bounce back inside the admin — never to an arbitrary URL.
  const next = String(formData.get("next") ?? "");
  redirect(/^\/admin(\/|$|\?)/.test(next) && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

export type SaveResult = { ok: true; savedAt: string } | { ok: false; errors: string[] };

export async function saveContentAction(next: unknown): Promise<SaveResult> {
  await requireAdmin();
  const res = await saveContent(next);
  if (!res.ok) return res;
  // Every page reads content, so refresh the lot.
  revalidatePath("/", "layout");
  return { ok: true, savedAt: new Date().toISOString() };
}

/**
 * Replace the live copy with the version shipped in this deploy.
 *
 * Saved content always wins over the code, which is right nearly always —
 * but it means a deploy that rewrites the wording cannot show up on a site
 * that has been edited. This puts the new wording back. The current version
 * is snapshotted first by saveContent(), so it is undoable from History.
 */
export async function resetToShippedAction(): Promise<SaveResult> {
  await requireAdmin();
  const res = await saveContent(structuredClone(seed));
  if (!res.ok) return res;
  revalidatePath("/", "layout");
  return { ok: true, savedAt: new Date().toISOString() };
}

export async function restoreBackupAction(name: string): Promise<SaveResult> {
  await requireAdmin();
  const res = await restoreBackup(name);
  if (!res.ok) return res;
  revalidatePath("/", "layout");
  return { ok: true, savedAt: new Date().toISOString() };
}

/* ------------------------------------------------------------------ */
/* Leads                                                               */
/* ------------------------------------------------------------------ */

export async function setLeadStatusAction(id: string, status: LeadStatus) {
  await requireAdmin();
  if (!LEAD_STATUSES.includes(status)) return { ok: false };
  const ok = await updateSubmission(id, { status });
  revalidatePath("/admin", "layout");
  return { ok };
}

export async function saveLeadNotesAction(id: string, notes: string) {
  await requireAdmin();
  const ok = await updateSubmission(id, { notes: notes.slice(0, 5000) });
  revalidatePath("/admin", "layout");
  return { ok };
}

export async function deleteLeadAction(id: string) {
  await requireAdmin();
  const ok = await deleteSubmission(id);
  revalidatePath("/admin", "layout");
  return { ok };
}

/* ------------------------------------------------------------------ */
/* Media                                                               */
/* ------------------------------------------------------------------ */

/** Where in the content a media URL is used, as readable breadcrumbs. */
/** Where a media URL appears in a content object, as readable breadcrumbs. */
function usagesIn(content: unknown, url: string): string[] {
  const hits: string[] = [];
  const walk = (v: unknown, trail: string[]) => {
    if (typeof v === "string") {
      if (v === url) hits.push(trail.join(" › "));
    } else if (Array.isArray(v)) {
      v.forEach((item, i) => {
        const label =
          item && typeof item === "object"
            ? String((item as Record<string, unknown>).client ?? (item as Record<string, unknown>).name ?? i + 1)
            : String(i + 1);
        walk(item, [...trail, label]);
      });
    } else if (v && typeof v === "object") {
      for (const [k, child] of Object.entries(v)) walk(child, [...trail, k]);
    }
  };
  walk(content, []);
  return hits;
}

async function findUsages(url: string): Promise<string[]> {
  return usagesIn(await getContent(), url);
}

export async function listMediaAction(): Promise<(MediaFile & { usedIn: string[] })[]> {
  await requireAdmin();
  const [files, content] = await Promise.all([listMedia(), getContent()]);
  // One content read for the whole list, not one per file.
  return files.map((m) => ({ ...m, usedIn: usagesIn(content, m.url) }));
}

export async function deleteMediaAction(
  url: string,
  force = false
): Promise<{ ok: boolean; usedIn?: string[] }> {
  await requireAdmin();
  const usedIn = await findUsages(url);
  // Deleting something the live site plays would leave a hole. Ask first.
  if (usedIn.length && !force) return { ok: false, usedIn };
  const ok = await deleteMedia(url);
  revalidatePath("/admin", "layout");
  return { ok };
}
