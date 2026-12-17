import Link from "next/link";
import { getContent } from "@/lib/content";
import { isSiteProject, publishedProjects } from "@/lib/work";
import GlitchText from "@/components/GlitchText";
import ReelCard from "@/components/ReelCard";
import SiteCard from "@/components/SiteCard";

/**
 * HOME: SELECTED WORK.
 * Three websites as browser windows, straight under the hero, with a link
 * to the rest; any video projects follow as 9:16 cards. Renders nothing until at
 * least one project is published (Admin → Site copy → Work → tick
 * Published). No empty rail, no placeholder cards.
 */
export default async function SelectedWork() {
  const content = await getContent();
  const all = publishedProjects(content);
  if (all.length === 0) return null;
  const allSites = all.filter(isSiteProject);
  // Three on the home page: the ones picked in Admin → Site copy → Home →
  // Work picks, in that order, or the first three when none of them match.
  const picked = content.home.workPicks
    .map((slug) => allSites.find((p) => p.slug === slug))
    .filter((p) => p !== undefined);
  const sites = (picked.length > 0 ? picked : allSites).slice(0, 3);
  const reels = all.filter((p) => !isSiteProject(p)).slice(0, 4);
  const seeAll = all.length > sites.length + reels.length ? `SEE ALL ${all.length} PROJECTS ↗` : "SEE ALL WORK ↗";

  return (
    <section
      className="section-y bg-void"
      data-section="02"
      data-section-label="SELECTED WORK"
      aria-labelledby="selected-title"
    >
      <div className="wrap">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="t-label mb-4 text-voltage-yellow">{content.work.eyebrow}</p>
            <h2 id="selected-title" className="t-display t-d2 text-paper">
              <GlitchText text={content.work.title} />
            </h2>
            {sites.length > 0 && (
              <p className="t-body mt-5 max-w-xl text-paper/60">{content.work.homeSub}</p>
            )}
          </div>
          <Link href="/work" data-cursor="link" className="link-rule shrink-0 self-start md:self-auto">
            {seeAll}
          </Link>
        </div>

        {sites.length > 0 && (
          <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-6">
            {sites.map((p, i) => {
              // Three across; two get half the row each; a lone project gets all of it.
              const feature = sites.length < 3;
              const span = sites.length === 1 ? "sm:col-span-2 lg:col-span-6" : feature ? "lg:col-span-3" : "lg:col-span-2";
              return <SiteCard key={p.slug} project={p} index={i} feature={feature} className={span} />;
            })}
          </div>
        )}

        {reels.length > 0 && (
          <div className={`grid gap-6 sm:grid-cols-2 xl:grid-cols-4 ${sites.length > 0 ? "mt-20" : "mt-12"}`}>
            {reels.map((p, i) => (
              <ReelCard key={p.slug} project={p} index={sites.length + i} width="100%" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
