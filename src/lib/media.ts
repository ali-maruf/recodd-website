import "server-only";
import fs from "node:fs";
import path from "node:path";
import { backend, hasBlob } from "./backend";
import { UPLOADS_DIR, ensureDataDirs } from "./storage";

export type MediaKind = "video" | "image" | "captions";

export const MEDIA_TYPES: Record<string, { mime: string; kind: MediaKind }> = {
  mp4: { mime: "video/mp4", kind: "video" },
  m4v: { mime: "video/mp4", kind: "video" },
  webm: { mime: "video/webm", kind: "video" },
  mov: { mime: "video/quicktime", kind: "video" },
  jpg: { mime: "image/jpeg", kind: "image" },
  jpeg: { mime: "image/jpeg", kind: "image" },
  png: { mime: "image/png", kind: "image" },
  webp: { mime: "image/webp", kind: "image" },
  avif: { mime: "image/avif", kind: "image" },
  gif: { mime: "image/gif", kind: "image" },
  vtt: { mime: "text/vtt; charset=utf-8", kind: "captions" },
};

/** Default 1 GB: big enough for a 4K showreel. Override with UPLOAD_MAX_MB. */
export const MAX_UPLOAD_BYTES = (Number(process.env.UPLOAD_MAX_MB) || 1024) * 1024 * 1024;
export const MAX_UPLOAD_LABEL =
  MAX_UPLOAD_BYTES >= 1024 ** 3 ? `${+(MAX_UPLOAD_BYTES / 1024 ** 3).toFixed(1)} GB` : `${Math.round(MAX_UPLOAD_BYTES / 1024 ** 2)} MB`;

export type MediaFile = {
  name: string;
  url: string;
  kind: MediaKind;
  size: number;
  createdAt: string;
};

export function extOf(name: string) {
  return name.split(/[?#]/)[0].split(".").pop()?.toLowerCase() ?? "";
}

/** Stored names are the only thing ever joined onto UPLOADS_DIR. */
export function isSafeMediaName(name: string) {
  return /^[a-z0-9][a-z0-9._-]{0,180}$/i.test(name) && !name.includes("..") && extOf(name) in MEDIA_TYPES;
}

/** "My Showreel FINAL (2).MOV" -> "lx3k2a-my-showreel-final-2.mov" */
export function makeStoredName(original: string) {
  const ext = extOf(original);
  const base = original
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "file";
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  return `${id}-${base}.${ext}`;
}

export function mediaPath(name: string) {
  return path.join(UPLOADS_DIR, name);
}

export function mediaUrl(name: string) {
  return `/media/${name}`;
}

export function kindOf(name: string): MediaKind {
  return MEDIA_TYPES[extOf(name)]?.kind ?? "image";
}

/* ------------------------------------------------------------------ */

async function listBlob(): Promise<MediaFile[]> {
  const { list } = await import("@vercel/blob");
  const out: MediaFile[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ cursor, limit: 1000 });
    for (const b of page.blobs) {
      if (!(extOf(b.pathname) in MEDIA_TYPES)) continue;
      out.push({
        name: b.pathname,
        url: b.url,
        kind: kindOf(b.pathname),
        size: b.size,
        createdAt: new Date(b.uploadedAt).toISOString(),
      });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function listFiles(): MediaFile[] {
  ensureDataDirs();
  if (!fs.existsSync(UPLOADS_DIR)) return [];
  return fs
    .readdirSync(UPLOADS_DIR)
    .filter(isSafeMediaName)
    .map((name) => {
      const st = fs.statSync(mediaPath(name));
      return { name, url: mediaUrl(name), kind: kindOf(name), size: st.size, createdAt: st.mtime.toISOString() };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listMedia(): Promise<MediaFile[]> {
  if (backend() === "cloud") return hasBlob() ? listBlob() : [];
  return listFiles();
}

/**
 * Delete by URL — the one identifier both backends share (a Blob URL, or
 * the /media/<name> path a file-backed install serves).
 */
export async function deleteMedia(url: string): Promise<boolean> {
  if (/^https?:\/\//i.test(url)) {
    if (!hasBlob()) return false;
    try {
      const { del } = await import("@vercel/blob");
      await del(url);
      return true;
    } catch (err) {
      console.error("[REC ODD] Could not delete upload:", (err as Error).message);
      return false;
    }
  }

  const name = url.replace(/^\/media\//, "");
  if (!isSafeMediaName(name)) return false;
  const file = mediaPath(name);
  if (!fs.existsSync(file)) return false;
  fs.rmSync(file);
  return true;
}
