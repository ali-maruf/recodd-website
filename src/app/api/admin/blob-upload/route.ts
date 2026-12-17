import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { adminGuard } from "@/lib/admin";
import { MAX_UPLOAD_BYTES, MEDIA_TYPES, extOf, makeStoredName } from "@/lib/media";
import { hasBlob } from "@/lib/backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED = [...new Set(Object.values(MEDIA_TYPES).map((t) => t.mime.split(";")[0]))];

/**
 * Hands the browser a short-lived token so it can upload straight to Vercel
 * Blob. The file never passes through this server, which matters twice over:
 * serverless requests are capped at 4.5 MB, and a big video would otherwise
 * have to be buffered somewhere.
 *
 * Only used when the site runs on a host with no disk; a normal server uses
 * /api/admin/upload instead.
 */
export async function POST(request: Request): Promise<Response> {
  const denied = await adminGuard(request);
  if (denied) return denied;

  if (!hasBlob()) {
    return Response.json(
      { error: "Image storage is not set up. Add Blob under Storage in your Vercel project." },
      { status: 503 }
    );
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const ext = extOf(pathname);
        if (!(ext in MEDIA_TYPES)) {
          throw new Error(`.${ext || "?"} files aren't supported. Use MP4, MOV, WebM, JPG, PNG, WebP, AVIF, GIF or VTT.`);
        }
        return {
          allowedContentTypes: ALLOWED,
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          // Same naming as the file backend: unique, lowercase, safe.
          pathname: makeStoredName(pathname),
          addRandomSuffix: false,
        };
      },
      onUploadCompleted: async ({ blob }) => {
        console.info(`[REC ODD] Uploaded ${blob.pathname}`);
      },
    });
    return Response.json(result);
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 400 });
  }
}
