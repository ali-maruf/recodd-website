"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import PixelStudio from "@/components/pixel-studio/PixelStudio";
import type { StudioPhase } from "@/components/pixel-studio/studio.js";

export type TicketProject = {
  slug: string;
  client: string;
  /** "CLIENT PROJECT", or the project's own label, e.g. STUDIO SAMPLE. */
  kind: string;
  cover: string;
  host: string;
};

const STEPS: { id: StudioPhase; n: string; title: string; line: string }[] = [
  { id: "brief", n: "01", title: "BRIEF IN", line: "What the business does, who it is for, how people book." },
  { id: "write", n: "02", title: "WRITE", line: "The headline, the prices and the button, in plain words." },
  { id: "design", n: "03", title: "DESIGN", line: "Type, colour and layout, on a phone screen first." },
  { id: "build", n: "04", title: "BUILD", line: "Fast pages, a tested enquiry form, then the big screen." },
  { id: "live", n: "05", title: "LIVE", line: "A finished site from our portfolio." },
];
const ORDER = STEPS.map((s) => s.id);

/**
 * THE LIVING STUDIO — the pixel studio with a job ticket beside it.
 *
 * The launch scene in the studio sends its phases here: a brief comes in,
 * the words are written, the design is drawn, the site is built, and the
 * ticket ends on a real site from the portfolio, labelled as a client
 * project or a studio sample. The characters are fictional and say so.
 *
 * Before the script runs (and if it never does) the ticket shows its last
 * step: every box ticked and a real project on screen.
 */
export default function LivingStudio({ projects }: { projects: TicketProject[] }) {
  const [phase, setPhase] = useState<StudioPhase>("live");
  const [index, setIndex] = useState(0);
  const runs = useRef(0);

  const onPhase = useCallback(
    (next: StudioPhase) => {
      if (next === "brief") {
        // The first run shows the first project; each run after that the next one.
        if (runs.current > 0 && projects.length > 0) setIndex((i) => (i + 1) % projects.length);
        runs.current += 1;
      }
      setPhase(next);
    },
    [projects.length]
  );

  const step = ORDER.indexOf(phase);
  const project = projects.length > 0 ? projects[index % projects.length] : null;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="min-w-0 lg:col-span-7">
        <PixelStudio onPhase={onPhase} />
      </div>

      <aside className="ls-ticket lg:col-span-5" aria-label="Demo job ticket" data-phase={phase}>
        <div className="flex items-center justify-between gap-3 border-b-[3px] border-paper px-4 py-3">
          <p className="t-label text-paper">JOB TICKET · DEMO</p>
          <p className="t-label flex items-center gap-2 text-voltage-yellow">
            <span className={`block h-2 w-2 ${phase === "live" ? "bg-voltage-yellow" : "rec-dot bg-signal-red"}`} aria-hidden="true" />
            {phase === "live" ? "DONE" : STEPS[step].title}
          </p>
        </div>

        <ol className="ls-steps">
          {STEPS.map((s, i) => {
            const state = i < step ? "done" : i === step ? (phase === "live" ? "done" : "now") : "next";
            return (
              <li key={s.id} className="ls-step" data-state={state}>
                <span className="ls-box" aria-hidden="true" />
                <span className="t-label ls-n tnum">{s.n}</span>
                <span className="min-w-0">
                  <span className="t-label block text-paper">
                    {s.title}
                    <span className="sr-only">{state === "done" ? ", done" : state === "now" ? ", in progress" : ", to do"}</span>
                  </span>
                  <span className="ls-line mt-1.5 block">{s.line}</span>
                </span>
              </li>
            );
          })}
        </ol>

        {/* The screen: one picture per step, swapped with a hard wipe. */}
        <div className="ls-screen" aria-hidden={phase !== "live"}>
          <div className="ls-bar" aria-hidden="true">
            <i className="bg-signal-red" />
            <i className="bg-voltage-yellow" />
            <i className="bg-paper/40" />
            <span className="t-label ml-2 truncate">{phase === "live" && project ? project.host : "draft.preview"}</span>
          </div>
          <div className="ls-view">
            {phase !== "live" && (
              <div key={phase} className="ls-frame ls-draft" data-step={phase} aria-hidden="true">
                <div className="ls-d-nav">
                  <i />
                  <i />
                </div>
                <div className="ls-d-head" />
                <div className="ls-d-head ls-d-short" />
                <div className="ls-d-copy">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="ls-d-swatches">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="ls-d-btn" />
                <div className="ls-d-grid">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="ls-d-progress">
                  <i />
                </div>
                {phase === "brief" && (
                  <p className="ls-brief">
                    SAMPLE BRIEF
                    <br />3–5 pages · phone first · book button up top
                  </p>
                )}
              </div>
            )}
            {phase === "live" && project && (
              <div key={`live-${project.slug}`} className="ls-frame ls-live">
                <Image
                  src={project.cover}
                  alt={`The ${project.client} home page`}
                  fill
                  sizes="(max-width: 1024px) 90vw, 36vw"
                  className="object-cover object-top"
                />
                <span className="t-label absolute left-3 top-3 bg-voltage-yellow px-2 py-1 text-void">{project.kind}</span>
              </div>
            )}
          </div>
        </div>

        {project && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-[3px] border-paper px-4 py-3.5">
            <p className="t-label min-w-0 leading-relaxed text-paper">
              {phase === "live" ? "" : "UP NEXT: "}
              {project.kind} · {project.client}
            </p>
            <Link href={`/work/${project.slug}`} className="t-label link-rule shrink-0" data-cursor="link">
              SEE THE PROJECT ↗
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
