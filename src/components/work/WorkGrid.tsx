import { getContent } from "@/lib/content";
import { isSiteProject, publishedProjects } from "@/lib/work";
import Arcade from "@/components/work/Arcade";
import { timelineNote } from "@/lib/timeline";
import ReelCard from "@/components/ReelCard";
import MagneticButton from "@/components/MagneticButton";

/**
 * WORK, AS A GRID.
 * Every published project on one page: two large, the rest three across,
 * one column on a phone. Plain document flow, so nothing is pinned, cut off
 * or out of reach of the keyboard. The sideways rail (WorkRail) is kept in
 * the codebase but no longer used here.
 */
export default async function WorkGrid() {
  const content = await getContent();
  const { work } = content;
  const all = publishedProjects(content);
  const sites = all.filter(isSiteProject);
  const reels = all.filter((p) => !isSiteProject(p));

  return (
    <section
      className="room-arcade arcade-hall section-y"
      data-section="01"
      data-section-label="THE WORK"
      aria-labelledby="work-title"
    >
      <div className="wrap">
        <p className="t-label mb-4 flex flex-wrap items-center gap-3 text-voltage-yellow">
          <span className="factory-sign">THE ARCADE OF THINGS WE BUILT</span>
          {work.eyebrow}
        </p>
        <h1 id="work-title" className="t-display t-d1 text-paper">
          {work.title}
        </h1>
        <p className="t-lead mt-5 max-w-xl text-paper/70">{work.homeSub}</p>

        {sites.length > 0 && (
          <div className="mt-14">
            <p className="t-label mb-8 text-paper/60">
              {sites.length} MACHINES · FREE PLAY · PICK ONE TO SEE HOW IT WAS BUILT
            </p>
            <Arcade projects={sites} />
          </div>
        )}

        {reels.length > 0 && (
          <div className={`grid gap-6 sm:grid-cols-2 xl:grid-cols-4 ${sites.length > 0 ? "mt-20" : "mt-12"}`}>
            {reels.map((p, i) => (
              <ReelCard key={p.slug} project={p} index={sites.length + i} width="100%" />
            ))}
          </div>
        )}

        {/* Closing panel, carried over from the end of the old rail. */}
        <div className="mt-20 flex flex-col gap-6 border-[3px] border-signal-red bg-signal-red p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="t-display text-void" style={{ fontSize: "clamp(2rem, 4vw, 3.4rem)" }}>
              YOUR TURN
            </h2>
            <p className="t-body mt-3 max-w-xl text-void/80">
              A fixed-price website. {timelineNote(content)}
            </p>
          </div>
          <div className="shrink-0">
            <MagneticButton href="/book" variant="black">
              GET A QUOTE
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
}
