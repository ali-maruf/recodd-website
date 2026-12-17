import "server-only";
import type { Submission } from "./submissions";

/**
 * Emails a new enquiry to the studio through Resend.
 *
 * Optional: with no RESEND_API_KEY the lead is still saved and shown in
 * Admin → Leads, and this quietly does nothing. Set these to get alerts:
 *   RESEND_API_KEY   from resend.com
 *   ENQUIRY_TO_EMAIL where alerts are sent (defaults to the site email)
 *   ENQUIRY_FROM     a verified sending address on your domain
 *
 * Never throws: a failed email must not lose the enquiry. Returns whether
 * the email actually went out, so the caller can tell the visitor the truth
 * when storage is unavailable too (e.g. on a host with no writable disk).
 */
export async function notifyNewEnquiry(lead: Submission, siteEmail: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;

  const to = process.env.ENQUIRY_TO_EMAIL || siteEmail;
  const from = process.env.ENQUIRY_FROM || `REC ODD Studios <onboarding@resend.dev>`;
  const line = (k: string, v: string) => `${k.padEnd(12)} ${v || "—"}`;
  const text = [
    `New enquiry — ${lead.business}`,
    "",
    line("Name", lead.name),
    line("Email", lead.email),
    line("Phone", lead.phone),
    line("Business", lead.business),
    line("Web/IG", lead.web),
    line("Location", `${lead.suburb}, ${lead.state}`),
    line("Industry", lead.industry),
    line("Needs", lead.need),
    line("Budget", lead.budget),
    "",
    "What they want to promote:",
    lead.promote,
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: lead.email,
        subject: `NEW ENQUIRY — ${lead.business} (${lead.budget})`,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(`[REC ODD] Enquiry email failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[REC ODD] Enquiry email failed:", (err as Error).message);
    return false;
  }
}
