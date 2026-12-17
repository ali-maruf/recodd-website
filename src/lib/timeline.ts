import type { Content } from "./content-types";

/**
 * "Live within a week" is true of the standard build only, and only once
 * the client's photos and content are in. This builds the qualified line
 * from the package list itself, so it follows any change to the tiers:
 * "Website: live within a week. Flagship: live in two weeks. Both once we
 * have your photos and content."
 */
export function timelineNote(content: Content): string {
  const builds = content.website.tiers.filter((t) => t.period !== "/MO");
  const parts = builds
    .map((t) => {
      const f = t.features.find((x) => /\blive\b/i.test(x));
      if (!f) return "";
      const name = t.name.charAt(0) + t.name.slice(1).toLowerCase();
      return `${name}: ${f.charAt(0).toLowerCase()}${f.slice(1)}.`;
    })
    .filter(Boolean);
  if (parts.length === 0) return "";
  return `${parts.join(" ")} ${parts.length > 1 ? "Both" : "It"} once we have your photos and content.`;
}

/** The timing feature of one tier, e.g. "Live in two weeks", or "". */
export const tierTiming = (features: string[]) => features.find((x) => /\blive\b/i.test(x)) ?? "";
