import type { Content } from "./content-types";

type Site = Content["site"];

/**
 * Contact details are shown only when they are real. A blank or placeholder
 * value renders nothing at all, so the site never prints an empty "Call us"
 * or a link that goes nowhere.
 */
export function publicPhone(site: Site): { label: string; href: string } | null {
  const digits = site.phone.replace(/\D/g, "");
  // Too short to be a number, or the template's +61 400 000 000.
  if (digits.length < 8 || /^(61|0)?4?0+$/.test(digits)) return null;
  return { label: site.phone.trim(), href: `tel:${site.phone.replace(/[^\d+]/g, "")}` };
}

/** The address must be valid and switched on (Site-wide → Email public). */
export function publicEmail(site: Site): string | null {
  const email = site.email.trim();
  if (!site.emailPublic || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  return email;
}

/** Eleven digits, not all zeros. */
export function publicAbn(site: Site): string | null {
  const digits = site.abn.replace(/\s/g, "");
  return /^\d{11}$/.test(digits) && !/^0+$/.test(digits) ? site.abn.trim() : null;
}

/** Where to point someone when a form cannot be delivered. */
export function fallbackContact(site: Site): string {
  const email = publicEmail(site);
  if (email) return `email us at ${email}`;
  const phone = publicPhone(site);
  if (phone) return `call us on ${phone.label}`;
  return `message us on Instagram ${site.instagramHandle}`;
}
