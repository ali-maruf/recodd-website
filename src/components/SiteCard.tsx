import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/content-types";
import PixelReveal from "./PixelReveal";
import { projectLabel, projectPlace, siteHost } from "@/lib/work";

/**
 * A website project as a pixel browser window: the live site's home page
 * in the viewport, its address in the bar. The window opens the project
 * page; the link underneath opens the site itself.
 */
export default function SiteCard({
  project,
  index,
  feature = false,
  eager = false,
  className = "",
}: {
  project: Project;
  index: number;
  feature?: boolean;
  /** Load the screenshot straight away (cards at the top of a page). */
  eager?: boolean;
  className?: string;
}) {
  const label = projectLabel(project);
  const cover = project.cover.trim();
  const host = siteHost(project.siteUrl);
  const place = projectPlace(project);

  return (
    <article className={`group relative flex min-w-0 flex-col ${className}`}>
      <Link
        href={`/work/${project.slug}`}
        data-cursor="link"
        className="block"
        aria-label={`${label ? `${label}: ` : ""}${project.client} — ${project.headline.trim().replace(/\.$/, "")}. View the project.`}
      >
        <div className="border-[3px] border-paper bg-void transition-[transform,box-shadow] duration-200 group-hover:-translate-x-1.5 group-hover:-translate-y-1.5 group-hover:shadow-[10px_10px_0_0_var(--color-voltage-yellow)] group-focus-within:shadow-[10px_10px_0_0_var(--color-voltage-yellow)] motion-reduce:transform-none">
          {/* chrome */}
          <div className="flex items-center gap-3 border-b-[3px] border-paper px-3 py-2">
            <span className="flex gap-1.5" aria-hidden="true">
              <i className="block h-2.5 w-2.5 bg-signal-red" />
              <i className="block h-2.5 w-2.5 bg-voltage-yellow" />
              <i className="block h-2.5 w-2.5 bg-paper/40" />
            </span>
            <span className="t-label min-w-0 flex-1 truncate border-[2px] border-paper/25 px-2 py-1 text-paper/60">
              {host}
            </span>
            <span className="t-label shrink-0 text-voltage-yellow tnum" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>

          {/* viewport */}
          <PixelReveal cols={16} rows={9}>
            <div className="relative overflow-hidden bg-carbon" style={{ aspectRatio: "12 / 7" }}>
              {cover ? (
                <Image
                  src={cover}
                  alt={`The ${project.client} home page`}
                  fill
                  priority={eager}
                  sizes={feature ? "(max-width: 1024px) 92vw, 46vw" : "(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 31vw"}
                  className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"
                />
              ) : (
                <div className="sc-hatch absolute inset-0 flex items-center justify-center p-6 text-center">
                  <span className="t-sub bg-void px-3 py-2 text-xl text-paper">{project.client}</span>
                </div>
              )}

              {label && (
                <span className="t-label absolute left-3 top-3 bg-voltage-yellow px-2 py-1 text-void">{label}</span>
              )}
              <span className="t-label absolute bottom-3 left-3 bg-void px-2 py-1 text-paper opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100">
                VIEW PROJECT →
              </span>
            </div>
          </PixelReveal>
        </div>
      </Link>

      <div className="flex flex-1 flex-col pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h3 className={`t-sub text-paper ${feature ? "text-3xl md:text-4xl" : "text-2xl"}`}>{project.client}</h3>
          <p className="t-label text-paper/45">
            {[project.niche.trim(), place].filter(Boolean).join(" · ")}
          </p>
        </div>
        {project.headline.trim() && <p className="t-body mt-3 text-paper/65">{project.headline}</p>}
        <a
          href={project.siteUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-cursor="link"
          className="link-rule mt-4 self-start"
        >
          VISIT LIVE SITE ↗<span className="sr-only"> ({host}, opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}
