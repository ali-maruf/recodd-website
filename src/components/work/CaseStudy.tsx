import Link from "next/link";
import type { Project } from "@/lib/content-types";
import { filledResults, filledShots, isSiteProject, projectLabel, projectPlace, siteHost } from "@/lib/work";
import Image from "next/image";
import { resolveReel } from "@/lib/reel";
import GlitchText from "@/components/GlitchText";
import MagneticButton from "@/components/MagneticButton";
import PixelReveal from "@/components/PixelReveal";
import ReelVideo from "@/components/ReelVideo";
import RegistrationMarks from "@/components/RegistrationMarks";
import Ticker from "@/components/Ticker";
import { projectColours } from "@/lib/projectColours";

/**
 * One project, in full. Shared by the public page (/work/<slug>) and the
 * signed-in preview (/work/preview/<slug>), so what is previewed is exactly
 * what gets published.
 *
 * Every block hides itself when it has nothing to show: a website sample
 * with no reels and no results is a brief, a link and a label, not a page
 * of empty frames.
 */
/** Black or white, whichever reads better on a colour: always at least 4.5:1. */
function inkOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#fafafa";
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (l + 0.05) / 0.0533 >= 0.9578 / (l + 0.05) ? "#0a0a0a" : "#fafafa";
}

export default async function CaseStudy({
  project,
  others,
  preview = false,
}: {
  project: Project;
  others: Project[];
  preview?: boolean;
}) {
  const label = projectLabel(project);
  const shots = filledShots(project);
  const results = filledResults(project);
  const reels = project.reels.filter((r) => resolveReel(r).kind !== "none");
  const colours = await projectColours(project.cover);
  const site = isSiteProject(project) && project.cover.trim();

  return (
    <article
      className="room-cartridge pt-[4.5rem] md:pt-[5.6rem]"
      style={{ "--cart-accent": colours.accent, "--cart-accent-ink": inkOn(colours.accent), "--cart-base": colours.base } as React.CSSProperties}
    >
      {/* MASTHEAD */}
      <header
        className="relative border-b-[6px] border-paper bg-void py-14 md:py-20"
        data-section="01"
        data-section-label="BRIEF"
      >
        <RegistrationMarks colour="var(--color-signal-red)" />
        <div className="wrap">
          {preview && (
            <p className="t-label mb-8 border-[3px] border-signal-red p-4 leading-relaxed text-signal-red" role="status">
              PREVIEW — NOT PUBLISHED. ONLY SOMEONE SIGNED IN TO THE ADMIN CAN SEE THIS PAGE.
            </p>
          )}

          <Link
            href="/work"
            data-cursor="link"
            className="t-label mb-10 inline-flex items-center gap-3 text-voltage-yellow"
          >
            <span className="pixel-arrow rotate-90" aria-hidden="true" />
            BACK TO THE WORK
          </Link>

          <p className="t-label mb-5 flex items-center gap-3 text-paper/60">
            <span className="cart-swatch" aria-hidden="true" />
            INSIDE THE CARTRIDGE
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {label && <span className="t-label bg-voltage-yellow px-3 py-2 text-void">{label}</span>}
            <span className="cta-solid t-label px-3 py-2">{project.niche}</span>
            {projectPlace(project) && <span className="t-label text-paper/45">{projectPlace(project)}</span>}
            <span className="t-label text-paper/45 tnum">{project.year}</span>
          </div>

          <h1 className="t-display t-d1 mt-8 text-paper">
            <GlitchText text={project.client} />
          </h1>
          {project.headline.trim() && (
            <p className="t-sub mt-5 max-w-3xl text-voltage-yellow" style={{ fontSize: "clamp(1.2rem, 2.4vw, 2rem)" }}>
              {project.headline}
            </p>
          )}

          {project.siteUrl.trim() && (
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <a
                href={project.siteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="live-link t-label"
              >
                <span className="rec-dot block h-3 w-3 bg-signal-red" aria-hidden="true" />
                VISIT THE LIVE SITE ↗<span className="sr-only"> ({siteHost(project.siteUrl)}, opens in a new tab)</span>
              </a>
              <span className="t-label text-paper/50">{siteHost(project.siteUrl)}</span>
            </div>
          )}
        </div>

        {/* INSIDE THE CARTRIDGE: the real home page, pulled apart into three
            layers. Decoration over the same screenshot shown whole below. */}
        {site && (
          <div className="wrap mt-14">
            <div className="explode" aria-hidden="true">
              <div className="explode-board">
                <span className="explode-chip" />
                <span className="explode-chip b" />
                <span className="explode-trace" />
              </div>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="explode-layer"
                  style={{ "--i": i, backgroundImage: `url(${project.cover})` } as React.CSSProperties}
                >
                  <span className="t-label">{String(i + 1).padStart(2, "0")} / 03</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="wrap">
          {/* A website project leads with the site itself. */}
          {site && (
            <figure className="mt-12 border-[3px] border-paper bg-void">
              <figcaption className="flex items-center gap-3 border-b-[3px] border-paper px-3 py-2.5">
                <span className="flex gap-1.5" aria-hidden="true">
                  <i className="block h-3 w-3 bg-signal-red" />
                  <i className="block h-3 w-3 bg-voltage-yellow" />
                  <i className="block h-3 w-3 bg-paper/40" />
                </span>
                <span className="t-label min-w-0 flex-1 truncate border-[2px] border-paper/25 px-2 py-1 text-paper/60">
                  {siteHost(project.siteUrl)}
                </span>
                <span className="t-label hidden text-paper/50 sm:inline">THE WHOLE SCREEN</span>
              </figcaption>
              <Image
                src={project.cover}
                alt={`The ${project.client} home page`}
                width={1440}
                height={840}
                sizes="(max-width: 1600px) 96vw, 1552px"
                priority
                className="block h-auto w-full"
              />
            </figure>
          )}
        </div>
      </header>

      {/* BRIEF + WHAT WENT INTO IT — editorial two column */}
      <section className="section-y bg-void" data-section="02" data-section-label="THE BRIEF">
        <div className="wrap grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <h2 className="t-label mb-6 text-signal-red">THE BRIEF</h2>
            <p className="t-body text-xl text-paper/80 md:text-2xl">{project.brief}</p>

            {project.deliverables.trim() && (
              <dl className="mt-12 border-t-[3px] border-paper/20 pt-6">
                <dt className="t-label text-paper/40">DELIVERED</dt>
                <dd className="t-body mt-2 text-paper">{project.deliverables}</dd>
              </dl>
            )}

            {label && (
              <p className="t-label mt-10 border-l-[3px] border-voltage-yellow pl-4 leading-relaxed text-paper/60">
                {label}. {/SAMPLE|CONCEPT/.test(label) ? "MADE BY THE STUDIO TO SHOW WHAT WE BUILD. " : ""}NOT A CLIENT COMMISSION.
              </p>
            )}
          </div>

          {shots.length > 0 && (
            <div className="md:col-span-6 md:col-start-7">
              <h2 className="t-label mb-6 text-signal-red">WHAT IS ON THE CARTRIDGE</h2>
              <ul className="border-t-[3px] border-paper">
                {shots.map((s, i) => (
                  <li key={s} className="flex items-baseline gap-5 border-b-[3px] border-paper py-5">
                    <span className="t-label shrink-0 text-voltage-yellow tnum">{String(i + 1).padStart(2, "0")}</span>
                    <span className="t-body text-lg text-paper/85">{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* THE REELS — hidden until the project has any */}
      {reels.length > 0 && (
        <section
          className="section-y border-y-[6px] border-paper bg-carbon"
          data-section="03"
          data-section-label="THE REELS"
          aria-labelledby="reels-title"
        >
          <div className="wrap">
            <h2 id="reels-title" className="t-display t-d2 text-paper">
              THE REELS
            </h2>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {reels.map((reel, i) => (
                <figure key={i} data-cursor="video">
                  <PixelReveal cols={9} rows={16} className="border-[3px] border-paper">
                    <div className="relative bg-void" style={{ aspectRatio: "9 / 16" }}>
                      <ReelVideo
                        source={reel}
                        title={`${project.client} — ${reel.caption}`}
                        controls
                        muted
                        className="h-full w-full object-cover"
                      />
                      <div className="fx-vignette pointer-events-none" />
                    </div>
                  </PixelReveal>
                  <figcaption className="t-label mt-3 flex items-center justify-between text-paper/50">
                    <span>{reel.caption}</span>
                    <span className="tnum">9:16</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* RESULTS — the evidence block, hidden until there are numbers */}
      {results.length > 0 && (
        <section
          className="section-y bg-voltage-yellow"
          data-section="04"
          data-section-label="RESULTS"
          aria-labelledby="results-title"
        >
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 id="results-title" className="t-display t-d1 text-void">
                RESULTS
              </h2>
              {project.resultsNote.trim() && <p className="t-label max-w-xs leading-relaxed text-void/70">{project.resultsNote}</p>}
            </div>

            <div className="mt-12 border-[3px] border-void bg-void">
              {/* Header row — reads like a report, not a marketing tile. */}
              <div className="hidden grid-cols-12 gap-px border-b-[3px] border-void bg-void md:grid">
                <span className="t-label col-span-5 bg-voltage-yellow px-5 py-3 text-void/70">METRIC</span>
                <span className="t-label col-span-2 bg-voltage-yellow px-5 py-3 text-void/70">BEFORE</span>
                <span className="t-label col-span-2 bg-voltage-yellow px-5 py-3 text-void/70">AFTER</span>
                <span className="t-label col-span-3 bg-voltage-yellow px-5 py-3 text-void/70">CHANGE</span>
              </div>

              {results.map((r) => (
                <div
                  key={r.label}
                  className="grid grid-cols-2 gap-px border-b-[3px] border-void bg-void last:border-b-0 md:grid-cols-12"
                >
                  <span className="t-label col-span-2 bg-voltage-yellow px-5 py-4 text-void md:col-span-5">{r.label}</span>
                  <span className="t-label col-span-1 bg-voltage-yellow px-5 py-4 text-void/70 tnum md:col-span-2">
                    <span className="mb-1 block text-void/60 md:hidden">BEFORE</span>
                    {r.before}
                  </span>
                  <span className="t-sub col-span-1 bg-voltage-yellow px-5 py-4 text-xl text-void tnum md:col-span-2">
                    <span className="t-label mb-1 block text-void/60 md:hidden">AFTER</span>
                    {r.after}
                  </span>
                  <span className="col-span-2 flex items-center gap-3 bg-void px-5 py-4 md:col-span-3">
                    <span className="t-sub text-xl text-voltage-yellow tnum">{r.delta}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* NEXT STEP */}
      <section className="border-y-[3px] border-paper/20 bg-void py-12" aria-label="Next step">
        <div className="wrap flex flex-wrap items-center gap-4">
          <MagneticButton href="/book" variant="red">
            GET A QUOTE
          </MagneticButton>
          <MagneticButton href="/work" variant="outline">
            BACK TO ALL WORK
          </MagneticButton>
        </div>
      </section>

      {/* MORE WORK */}
      {others.length > 0 && (
        <>
          <Ticker />
          <section className="section-y bg-void" aria-labelledby="more-title">
            <div className="wrap">
              <h2 id="more-title" className="t-label mb-10 text-voltage-yellow">
                MORE WORK
              </h2>
              <ul className="border-t-[3px] border-paper">
                {others.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/work/${p.slug}`}
                      data-cursor="link"
                      className="group flex flex-wrap items-center justify-between gap-4 border-b-[3px] border-paper py-7 transition-colors hover:bg-voltage-yellow"
                    >
                      <span className="t-display t-d3 text-paper transition-colors group-hover:text-void">{p.client}</span>
                      <span className="t-label text-paper/55 transition-colors group-hover:text-void/70">
                        {[projectPlace(p), p.metric.trim() || projectLabel(p) || p.niche.trim()].filter(Boolean).join(" — ")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}
    </article>
  );
}
