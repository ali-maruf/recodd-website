import { getContent } from "@/lib/content";
import { isSiteProject, projectLabel, publishedProjects, siteHost } from "@/lib/work";
import KineticHeadline from "@/components/KineticHeadline";
import LivingStudio, { type TicketProject } from "@/components/home/LivingStudio";
import StudioWalk from "@/components/home/StudioWalk";

// true: the scroll-driven studio walk. false: the earlier living studio with
// its job ticket, kept intact so it can come straight back.
const WALK = true;

/**
 * HOME: THE LIVING STUDIO.
 * A scripted pixel-art scene with four fictional characters, and a job ticket
 * that follows them from brief to a finished site. It labels itself as a
 * demo; its words live in components/pixel-studio/config.js. The finished
 * site on the ticket is a real published project with a cover, labelled
 * client project or studio sample exactly as it is on the work page.
 * It carries no data-section on purpose, so the numbered sections keep
 * their numbers.
 */
export default async function StudioFloor() {
  const content = await getContent();
  const sites = publishedProjects(content).filter((p) => isSiteProject(p) && p.cover.trim());
  // The home page's picks first, then the rest; alternate client work and
  // samples so the difference between the two labels is easy to see.
  const picked = content.home.workPicks
    .map((slug) => sites.find((p) => p.slug === slug))
    .filter((p) => p !== undefined);
  const ordered = [...picked, ...sites.filter((p) => !picked.includes(p))];
  const clients = ordered.filter((p) => !projectLabel(p));
  const others = ordered.filter((p) => projectLabel(p));
  const mixed = Array.from({ length: Math.max(clients.length, others.length) }, (_, i) => [clients[i], others[i]])
    .flat()
    .filter((p) => p !== undefined);

  const projects: TicketProject[] = mixed.slice(0, 6).map((p) => ({
    slug: p.slug,
    client: p.client,
    kind: projectLabel(p) || "CLIENT PROJECT",
    cover: p.cover,
    host: siteHost(p.siteUrl),
  }));

  if (WALK) return <StudioWalk projects={projects} />;

  return (
    <section className="ls section-y bg-void" aria-labelledby="ls-title">
      <div className="wrap">
        <div className="mb-10 grid gap-6 md:mb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="t-label mb-4 flex items-center gap-3 text-voltage-yellow">
              <span className="block h-2 w-2 bg-voltage-yellow" aria-hidden="true" />
              FICTIONAL DEMO · HOW A SITE GETS MADE
            </p>
            <h2 id="ls-title" className="t-display t-d2 text-paper">
              <KineticHeadline text="THE LIVING STUDIO" mark="living" />
            </h2>
          </div>
          <p className="t-body max-w-xl text-paper/80 lg:col-span-5">
            A brief comes in, the words get written, the design gets drawn and the site gets built. The four
            characters are made up. The finished site on the ticket is real: it comes from our portfolio and is
            labelled client project or studio sample.
          </p>
        </div>
        <LivingStudio projects={projects} />
      </div>
    </section>
  );
}
