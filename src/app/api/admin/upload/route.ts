import fs from "node:fs";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { adminGuard } from "@/lib/admin";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL, MEDIA_TYPES, extOf, makeStoredName, mediaPath, mediaUrl } from "@/lib/media";
import { ensureDataDirs } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/admin/upload?filename=<original name>
 * Body: the raw file bytes (not multipart).
 *
 * The body is streamed straight to disk, so a 900 MB showreel never sits
 * in memory, and the byte counter aborts anything over the limit mid-flight.
 */
export async function POST(request: Request) {
  const denied = await adminGuard(request);
  if (denied) return denied;

  const original = new URL(request.url).searchParams.get("filename") ?? "";
  const ext = extOf(original);
  if (!(ext in MEDIA_TYPES)) {
    return Response.json(
      { error: `.${ext || "?"} files aren't supported. Use MP4, MOV, WebM, JPG, PNG, WebP, AVIF, GIF or VTT.` },
      { status: 415 }
    );
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_UPLOAD_BYTES) {
    return Response.json({ error: `File is over the ${MAX_UPLOAD_LABEL} limit.` }, { status: 413 });
  }
  if (!request.body) return Response.json({ error: "Empty upload." }, { status: 400 });

  ensureDataDirs();
  const name = makeStoredName(original);
  const dest = mediaPath(name);

  let bytes = 0;
  const limiter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      bytes += chunk.length;
      if (bytes > MAX_UPLOAD_BYTES) cb(new Error("TOO_LARGE"));
      else cb(null, chunk);
    },
  });

  try {
    await pipeline(
      Readable.fromWeb(request.body as import("node:stream/web").ReadableStream),
      limiter,
      fs.createWriteStream(dest, { flags: "wx" })
    );
  } catch (err) {
    fs.rmSync(dest, { force: true });
    const tooLarge = err instanceof Error && err.message === "TOO_LARGE";
    return Response.json(
      { error: tooLarge ? `File is over the ${MAX_UPLOAD_LABEL} limit.` : "Upload was interrupted. Try again." },
      { status: tooLarge ? 413 : 400 }
    );
  }

  if (bytes === 0) {
    fs.rmSync(dest, { force: true });
    return Response.json({ error: "That file is empty." }, { status: 400 });
  }

  return Response.json({
    name,
    url: mediaUrl(name),
    kind: MEDIA_TYPES[ext].kind,
    size: bytes,
    createdAt: new Date().toISOString(),
  });
}
