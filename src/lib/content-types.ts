/**
 * Content types, derived from the seed file so they can never drift from
 * the data. Type-only: safe to import from client components.
 */
import type seed from "@content/content.json";

export type Content = typeof seed;
export type Project = Content["work"]["projects"][number];
export type Reel = Project["reels"][number];
export type HeroReel = Content["home"]["hero"]["reel"];
export type PricingTier = Content["services"]["pricing"]["tiers"][number];
export type TeamMember = Content["studio"]["team"][number];
