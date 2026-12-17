import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/content-types";
import { projectColours } from "@/lib/projectColours";
import { projectLabel, projectPlace, siteHost } from "@/lib/work";

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};

/**
 * THE ARCADE OF THINGS WE BUILT.
 *
 * Every published website project is an arcade cabinet: the marquee in the
 * client's own accent colour (read from its screenshot), the real home page
 * on the screen, and the label (Studio sample, Personal project) kept on
 * the marquee strip so nothing passes for client work that is not. The
 * whole cabinet opens the project page; the plaque underneath opens the
 * live site. At night the marquees glow; by day the hall is lit.
 */
export default async function Arcade({ projects }: { projects: Project[] }) {
  const cabs = await Promise.all(projects.map(async (p) => ({ p, c: await projectColours(p.cover) })));

  return (
    <ul className="arcade-floor grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
      {cabs.map(({ p, c }, i) => {
        const label = projectLabel(p);
        const host = siteHost(p.siteUrl);
        const marqueeInk = lum(c.accent) > 0.55 ? "#121110" : "#fafafa";
        return (
          <li key={p.slug} className={`cab-slot ${i % 2 ? "lg:mt-10" : ""}`}>
            <Link
              href={`/work/${p.slug}`}
              className="cab group"
              style={{ "--cab-accent": c.accent, "--cab-base": c.base, "--cab-ink": marqueeInk } as React.CSSProperties}
              aria-label={`${label ? `${label}: ` : ""}${p.client}. ${p.headline.trim().replace(/\.$/, "")}. Open the project.`}
            >
              <span className="cab-marquee">
                <span className="cab-name t-display">{p.client}</span>
                <span className="cab-strip t-label">
                  <span className="truncate">{p.niche.trim() || "WEBSITE"}</span>
                  {label && <span className="cab-tag">{label}</span>}
                </span>
              </span>
              <span className="cab-bezel">
                <span className="cab-screen">
                  {p.cover.trim() ? (
                    <Image
                      src={p.cover}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 24vw"
                      priority={i < 4}
                      className="cab-shot object-cover object-top"
                    />
                  ) : (
                    <span className="sc-hatch absolute inset-0" />
                  )}
                  <span className="cab-scan" aria-hidden="true" />
                  <span className="cab-attract t-label" aria-hidden="true">
                    PRESS START
                  </span>
                </span>
              </span>
              <span className="cab-panel" aria-hidden="true">
                <span className="cab-stick" />
                <span className="cab-buttons">
                  <i />
                  <i />
                </span>
              </span>
              <span className="cab-door">
                <span className="cab-coin" aria-hidden="true" />
                <span className="t-label">VIEW PROJECT</span>
                <span className="t-label tnum opacity-60" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </span>
            </Link>
            <div className="cab-plaque">
              <p className="t-body text-sm text-paper/75">{p.headline}</p>
              <p className="t-label mt-2 text-paper/50">{[projectPlace(p), p.year].filter(Boolean).join(" · ")}</p>
              {p.siteUrl.trim() && (
                <a href={p.siteUrl} target="_blank" rel="noopener noreferrer" className="link-rule mt-3 inline-block">
                  LIVE SITE ↗<span className="sr-only"> ({host}, opens in a new tab)</span>
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
