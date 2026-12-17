import type { MetadataRoute } from "next";
import { getContent, getProjectSlugs } from "@/lib/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getContent();
  const projectSlugs = await getProjectSlugs();
  const base = content.site.url;
  const now = new Date();

  const routes = ["", "/book", "/websites", "/work", "/services", "/studio", "/contact"].map((r) => ({
    url: `${base}${r}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    // The landing page is the one we send ads to, so it ranks alongside home.
    priority: r === "" || r === "/book" || r === "/websites" ? 1 : 0.8,
  }));

  const cases = projectSlugs.map((slug) => ({
    url: `${base}/work/${slug}`,
    lastModified: now,
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  return [...routes, ...cases];
}
