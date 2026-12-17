import fs from "node:fs";
import { Readable } from "node:stream";
import { MEDIA_TYPES, extOf, isSafeMediaName, mediaPath } from "@/lib/media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Serves files uploaded through the admin. Files dropped into public/ after
 * a production build are not served by Next, so uploads come through here.
 *
 * Supports HTTP Range requests: without them Safari refuses to play video
 * at all, and every browser needs them to seek.
 */
async function serve(request: Request, { params }: { params: Promise<{ name: string }> }, head: boolean) {
  const { name } = await params;
  if (!isSafeMediaName(name)) return new Response("Not found", { status: 404 });

  const file = mediaPath(name);
  let size: number;
  let mtime: Date;
  try {
    const st = await fs.promises.stat(file);
    if (!st.isFile()) throw new Error("not a file");
    size = st.size;
    mtime = st.mtime;
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const etag = `"${size.toString(16)}-${mtime.getTime().toString(16)}"`;
  const base: Record<string, string> = {
    "Content-Type": MEDIA_TYPES[extOf(name)].mime,
    "Accept-Ranges": "bytes",
    ETag: etag,
    "Last-Modified": mtime.toUTCString(),
    // Stored names are unique per upload, so a URL's bytes never change.
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };

  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: base });
  }

  const range = request.headers.get("range");
  let start = 0;
  let end = size - 1;
  let status = 200;

  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m || (m[1] === "" && m[2] === "")) {
      return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${size}` } });
    }
    if (m[1] === "") {
      // "bytes=-500" means the last 500 bytes.
      start = Math.max(0, size - Number(m[2]));
    } else {
      start = Number(m[1]);
      end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
    }
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${size}` } });
    }
    status = 206;
    base["Content-Range"] = `bytes ${start}-${end}/${size}`;
  }

  base["Content-Length"] = String(end - start + 1);
  if (head || size === 0) return new Response(null, { status, headers: base });

  const stream = fs.createReadStream(file, { start, end });
  return new Response(Readable.toWeb(stream) as ReadableStream, { status, headers: base });
}

export function GET(request: Request, ctx: { params: Promise<{ name: string }> }) {
  return serve(request, ctx, false);
}

export function HEAD(request: Request, ctx: { params: Promise<{ name: string }> }) {
  return serve(request, ctx, true);
}
