"use server";

import { getContent } from "@/lib/content";
import { addSubmission, type Submission } from "@/lib/submissions";
import { notifyNewEnquiry } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/admin";
import type { QuoteState } from "@/lib/quote";
import { fallbackContact } from "@/lib/contact-details";

const str = (fd: FormData, key: string, max = 2000) =>
  String(fd.get(key) ?? "").trim().slice(0, max);

/**
 * The landing page enquiry. Deliberately shorter than /contact — every
 * extra field on a landing form costs enquiries — so industry and the
 * website/socials are left blank and filled in on the follow-up call.
 * Leads land in the same inbox as everything else.
 */
export async function submitQuote(_prev: QuoteState, formData: FormData): Promise<QuoteState> {
  const { landing, site } = await getContent();

  // Honeypot: hidden from people, filled in by bots.
  if (str(formData, "company_website_url")) {
    return { status: "success", message: landing.form.success, errors: {}, values: {} };
  }

  const values = {
    name: str(formData, "name", 120),
    business: str(formData, "business", 160),
    email: str(formData, "email", 200),
    phone: str(formData, "phone", 40),
    suburb: str(formData, "suburb", 120),
    need: str(formData, "need", 120),
    budget: str(formData, "budget", 120),
    promote: str(formData, "promote", 4000),
  };

  const errors: QuoteState["errors"] = {};
  if (values.name.length < 2) errors.name = "Please enter your name";
  if (values.business.length < 2) errors.business = "Please enter your business name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) errors.email = "Please enter a valid email address";
  if (values.phone && !/^[+()\d\s-]{8,20}$/.test(values.phone)) errors.phone = "Please enter a valid phone number";
  if (values.suburb.length < 2) errors.suburb = "Please enter your suburb";
  if (!landing.form.needs.includes(values.need)) errors.need = "Please choose what you need";
  if (values.budget && !landing.form.budgets.includes(values.budget)) errors.budget = "Please choose a budget range";

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Please check the fields marked below.", errors, values };
  }

  if (!rateLimit(`quote:${await clientIp()}`, 5, 10 * 60 * 1000)) {
    return {
      status: "error",
      message: `Too many enquiries from this connection. Please try again shortly, or ${fallbackContact(site)}.`,
      errors: {},
      values,
    };
  }

  const full = {
    ...values,
    // Not asked for on the landing page — captured on the callback.
    web: "",
    state: "",
    industry: "",
    budget: values.budget || "Not given",
    promote: values.promote || "(no message — landing page enquiry)",
  };

  let stored = true;
  let lead: Submission;
  try {
    lead = await addSubmission(full);
  } catch (err) {
    // No writable disk. Keep going — the email still reaches the studio.
    stored = false;
    console.error("[REC ODD] Could not store landing enquiry:", err);
    lead = { id: "", createdAt: new Date().toISOString(), status: "new", notes: "", ...full };
  }

  const emailed = await notifyNewEnquiry(lead, site.email);

  if (!stored && !emailed) {
    return {
      status: "error",
      message: `Something went wrong our end and your enquiry was not saved. Please ${fallbackContact(site)}.`,
      errors: {},
      values,
    };
  }

  return { status: "success", message: landing.form.success, errors: {}, values: {} };
}
