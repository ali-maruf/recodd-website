"use server";

import { getContent } from "@/lib/content";
import { addSubmission, type Submission } from "@/lib/submissions";
import { notifyNewEnquiry } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/admin";
import type { EnquiryState, FieldName } from "@/lib/enquiry";
import { fallbackContact } from "@/lib/contact-details";

const str = (fd: FormData, key: string, max = 2000) =>
  String(fd.get(key) ?? "").trim().slice(0, max);

/**
 * Handles the /contact enquiry. Every valid lead is stored in
 * data/submissions.json and appears in Admin → Leads immediately.
 *
 * Email alerts are sent through lib/notify.ts when RESEND_API_KEY is set.
 */
export async function submitEnquiry(
  _prev: EnquiryState,
  formData: FormData
): Promise<EnquiryState> {
  const { contact, site } = await getContent();

  // Honeypot — bots fill every field they find. Pretend it worked.
  if (str(formData, "company_website_url")) {
    return { status: "success", message: contact.success, errors: {}, values: {} };
  }

  const values: Record<FieldName, string> = {
    name: str(formData, "name", 120),
    email: str(formData, "email", 200),
    phone: str(formData, "phone", 40),
    business: str(formData, "business", 160),
    web: str(formData, "web", 300),
    suburb: str(formData, "suburb", 120),
    state: str(formData, "state", 10),
    industry: str(formData, "industry", 120),
    budget: str(formData, "budget", 120),
    need: str(formData, "need", 120),
    promote: str(formData, "promote", 4000),
  };

  const errors: Partial<Record<FieldName, string>> = {};

  if (values.name.length < 2) errors.name = "ENTER YOUR NAME";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) errors.email = "ENTER A VALID EMAIL";
  if (values.phone && !/^[+()\d\s-]{8,20}$/.test(values.phone)) errors.phone = "ENTER A VALID PHONE NUMBER";
  if (values.business.length < 2) errors.business = "ENTER YOUR BUSINESS NAME";

  // Optional: someone asking for a website may not have one yet. When it is
  // given, accept a URL, a bare domain, or an @handle.
  if (
    values.web &&
    !/^@[\w.]+$/.test(values.web) &&
    !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+\S*$/i.test(values.web)
  ) {
    errors.web = "ENTER A URL OR AN @HANDLE";
  }

  if (values.suburb.length < 2) errors.suburb = "ENTER YOUR SUBURB";
  if (!contact.states.includes(values.state)) errors.state = "SELECT A STATE";
  if (!contact.industries.includes(values.industry)) errors.industry = "SELECT AN INDUSTRY";
  if (!contact.budgets.includes(values.budget)) errors.budget = "SELECT A BUDGET";
  if (!contact.needs.includes(values.need)) errors.need = "SELECT WHAT YOU NEED";
  if (values.promote.length < 10) errors.promote = "TELL US A LITTLE MORE (10+ CHARACTERS)";

  if (Object.keys(errors).length > 0) {
    return {
      status: "error",
      message: "NOT SENT YET — PLEASE CHECK THE FIELDS MARKED BELOW",
      errors,
      values,
    };
  }

  // Five valid enquiries per IP per 10 minutes is plenty for a human.
  if (!rateLimit(`enquiry:${await clientIp()}`, 5, 10 * 60 * 1000)) {
    return {
      status: "error",
      message: `TOO MANY ENQUIRIES FROM THIS CONNECTION — TRY AGAIN SHORTLY OR ${fallbackContact(site).toUpperCase()}`,
      errors: {},
      values,
    };
  }

  let stored = true;
  let lead: Submission;
  try {
    lead = await addSubmission(values);
  } catch (err) {
    // No writable disk (a serverless host, or a misconfigured volume). Carry
    // on rather than lose the enquiry: the email below still reaches us.
    stored = false;
    console.error("[REC ODD] Could not store enquiry:", err);
    lead = { id: "", createdAt: new Date().toISOString(), status: "new", notes: "", ...values };
  }

  // Awaited so a serverless host does not kill it mid-flight. Never throws.
  const emailed = await notifyNewEnquiry(lead, site.email);

  if (!stored && !emailed) {
    // Nowhere to put it and no way to send it — say so plainly instead of
    // showing a success message for an enquiry nobody will ever read.
    return {
      status: "error",
      message: `SOMETHING BROKE ON OUR END AND YOUR ENQUIRY WAS NOT SAVED — PLEASE ${fallbackContact(site).toUpperCase()}`,
      errors: {},
      values,
    };
  }

  return { status: "success", message: contact.success, errors: {}, values: {} };
}
