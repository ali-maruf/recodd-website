import type { Content, Project } from "./content-types";

/**
 * A project is public only when it has been explicitly published and has a
 * name. Nothing goes live because a field happens to be filled in.
 */
export const isPublished = (p: Project): boolean => p.published === true && p.client.trim().length > 0;

export const publishedProjects = (content: Content): Project[] => content.work.projects.filter(isPublished);

/** The label shown on a card, e.g. STUDIO SAMPLE. Blank means client work. */
export const projectLabel = (p: Project): string => p.label.trim().toUpperCase();

/** Statistics and results rows with nothing in them are never rendered. */
export const filledResults = (p: Project) => p.results.filter((r) => r.label.trim() && (r.after.trim() || r.delta.trim()));
export const filledShots = (p: Project) => p.shot.filter((s) => s.trim());
export const filledStats = (content: Content) => content.home.numbers.stats.filter((s) => s.label.trim());

/** "Dhaka, BD", or whichever half is filled in. Never a stray comma. */
export const projectPlace = (p: Project): string => [p.suburb, p.state].map((s) => s.trim()).filter(Boolean).join(", ");

/** The address as a visitor would type it: no scheme, no www, no trailing slash. */
export const siteHost = (url: string): string =>
  url.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");

/** A website project is shown as a browser window; one with a reel keeps the 9:16 card. */
export const isSiteProject = (p: Project): boolean =>
  p.siteUrl.trim().length > 0 && !p.reels.some((r) => r.muxPlaybackId.trim() || r.youtubeUrl.trim() || r.src.trim());

/** Reviews with nothing in them are never rendered. */
export const filledReviews = (content: Content) =>
  content.home.reviews.items.filter((r) => r.quote.trim() && (r.person.trim() || r.business.trim()));
