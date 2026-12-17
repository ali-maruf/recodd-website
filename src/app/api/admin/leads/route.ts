import { adminGuard } from "@/lib/admin";
import { listSubmissions, submissionsToCsv } from "@/lib/submissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/leads — every lead as a CSV that opens cleanly in Excel. */
export async function GET(request: Request) {
  const denied = await adminGuard(request);
  if (denied) return denied;

  const date = new Date().toISOString().slice(0, 10);
  return new Response(submissionsToCsv(await listSubmissions()), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rec-odd-leads-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
