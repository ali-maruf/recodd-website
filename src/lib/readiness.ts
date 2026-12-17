import "server-only";
import seed from "@content/content.json";
import { getContent } from "./content";
import { resolveReel } from "./reel";
import { publicEmail, publicPhone } from "./contact-details";
import { isPublished } from "./work";

export type ReadinessItem = {
  id: string;
  label: string;
  href: string;
  /** blocker: don't launch with this. polish: fix when you can. */
  level: "blocker" | "polish";
};

/**
 * What still needs a real answer before this site goes public. Anything
 * that is still exactly as shipped counts as demo content, because the
 * starter copy was written as an example, not as fact.
 */
export async function getReadiness(): Promise<ReadinessItem[]> {
  const c = await getContent();
  const out: ReadinessItem[] = [];
  const add = (id: string, label: string, href: string, level: ReadinessItem["level"] = "blocker") =>
    out.push({ id, label, href, level });

  // — Business identity ————————————————————————————————
  if (!publicEmail(c.site))
    add(
      "email",
      "No email is shown on the site. Enter a working address and tick “Email public” to show it",
      "/admin/content?tab=site",
      "polish"
    );
  if (!publicPhone(c.site))
    add("phone", "No phone number is shown on the site. Add one if you want calls", "/admin/content?tab=site", "polish");
  if (c.site.instagram === seed.site.instagram || c.site.tiktok === seed.site.tiktok)
    add("social", "Set your real Instagram and TikTok links", "/admin/content?tab=site");
  if (!/^\d{11}$/.test(c.site.abn.replace(/\s/g, "")) || /^0+$/.test(c.site.abn.replace(/\s/g, "")))
    add("abn", "Add your ABN (hidden everywhere until you do)", "/admin/content?tab=site", "polish");

  // — Claims about the business ————————————————————————
  const live = c.work.projects.filter(isPublished);
  const drafts = c.work.projects.length - live.length;
  if (live.length === 0)
    add(
      "projects",
      "No work is published yet, so the Work page shows its holding section. Add a sample and tick Published",
      "/admin/content?tab=work",
      "polish"
    );
  if (drafts > 0)
    add("drafts", `${drafts} project${drafts === 1 ? " is" : "s are"} saved but not published`, "/admin/content?tab=work", "polish");
  if (live.some((p) => !p.label.trim()))
    add(
      "labels",
      "A published project has no label, so it reads as client work. Label self-initiated work “Studio sample” or “Concept work”",
      "/admin/content?tab=work"
    );
  if (c.studio.team.some((m) => m.name.startsWith("TODO")))
    add("team", "Name the team members (or remove the extra cards)", "/admin/content?tab=studio");

  // — Media ————————————————————————————————————————
  if (!c.website.mock.image)
    add(
      "mock",
      "Upload a screenshot of a site you have built to replace the drawing on the home and quote pages (optional)",
      "/admin/content?tab=website",
      "polish"
    );
  // Optional since the hero leads with the website offer, not footage.
  if (resolveReel(c.home.hero.reel).kind === "none")
    add("showreel", "Add a showreel to the hero (optional)", "/admin/videos", "polish");
  if (c.studio.team.some((m) => !m.photo)) add("portraits", "Upload team portraits", "/admin/videos", "polish");
  if (!resolveReel(c.home.hero.reel).poster)
    add("poster", "Add a hero cover image (the first thing visitors see while the video loads)", "/admin/videos", "polish");

  // — Legal ————————————————————————————————————————
  add("legal", "Have the privacy policy and terms checked by an Australian lawyer", "/privacy", "polish");

  return out;
}
