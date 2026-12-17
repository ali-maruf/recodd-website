import { adminGuard } from "@/lib/admin";
import { getContent } from "@/lib/content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/admin/content — the live content.json as a download. Commit it
 * back to content/content.json to make admin edits part of the codebase.
 */
export async function GET(request: Request) {
  const denied = await adminGuard(request);
  if (denied) return denied;

  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(await getContent(), null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="content-${date}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
