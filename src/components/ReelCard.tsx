"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Project } from "@/lib/content-types";
import PixelReveal from "./PixelReveal";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { resolveReel } from "@/lib/reel";
import { youtubeEmbed } from "@/lib/youtube";
import { projectLabel, projectPlace } from "@/lib/work";

/**
 * A 9:16 project card. Hover plays the first reel silently — an uploaded
 * file plays in place, a YouTube reel mounts a chromeless loop — and the
 * click hands off to the case study.
 */
export default function ReelCard({
  project,
  index,
  width = "clamp(16rem, 24vw, 22rem)",
}: {
  project: Project;
  index: number;
  width?: string;
}) {
  const reduced = useReducedMotion();
  const video = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);
  const [hovering, setHovering] = useState(false);
  const reel = resolveReel(project.reels[0]);
  // A website sample has no reel: its cover image stands in for the poster.
  const cover = reel.poster || project.cover.trim();
  const label = projectLabel(project);

  const play = () => {
    if (reduced) return;
    setHovering(true);
    const v = video.current;
    if (!v || reel.kind !== "file") return;
    if (!v.getAttribute("src")) v.src = reel.src;
    void v.play().catch(() => {
      /* poster stays up if autoplay is refused */
    });
  };

  const stop = () => {
    setHovering(false);
    const v = video.current;
    if (!v) return;
    v.pause();
    v.currentTime = 0;
  };

  const toggleSound = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !sound;
    setSound(next);
    if (video.current) video.current.muted = !next;
  };

  return (
    <article
      className="group relative shrink-0"
      style={{ width }}
      data-cursor="reel"
      data-cursor-src={reel.kind === "file" ? reel.src : ""}
      data-cursor-poster={cover}
    >
      <Link
        href={`/work/${project.slug}`}
        className="block"
        onMouseEnter={play}
        onMouseLeave={stop}
        onFocus={play}
        onBlur={stop}
        aria-label={`${label ? `${label}: ` : ""}${[project.client, project.suburb.trim()].filter(Boolean).join(", ")} — ${project.headline}. View the project.`}
      >
        <PixelReveal cols={9} rows={16} className="border-[3px] border-paper">
          <div
            className="relative overflow-hidden bg-carbon"
            style={{ aspectRatio: "9 / 16", viewTransitionName: `reel-${project.slug}` }}
          >
            {cover && (
              <Image
                src={cover}
                alt=""
                fill
                sizes="(max-width: 640px) 90vw, (max-width: 1280px) 45vw, 22rem"
                className="object-cover"
              />
            )}

            {reel.kind === "file" && (
              <video
                ref={video}
                poster={reel.poster || undefined}
                muted={!sound}
                loop
                playsInline
                preload="none"
                className="absolute inset-0 h-full w-full object-cover"
                aria-hidden="true"
              />
            )}

            {reel.kind === "youtube" && hovering && (
              <iframe
                src={youtubeEmbed(reel.id, "background")}
                title=""
                tabIndex={-1}
                aria-hidden="true"
                allow="autoplay; encrypted-media"
                className="pointer-events-none absolute left-1/2 top-1/2 h-full -translate-x-1/2 -translate-y-1/2"
                // Shorts are 9:16 already; a 16:9 video is cropped to fill.
                style={{ border: 0, width: "316%" }}
              />
            )}

            {/* No image yet: a neutral slate carrying the name, never an
                instruction meant for whoever runs the site. */}
            {reel.kind === "none" && !cover && (
              <div className="sc-hatch absolute inset-0 flex items-center justify-center p-6 text-center">
                <span className="t-sub bg-void px-3 py-2 text-xl text-paper">{project.client}</span>
              </div>
            )}

            <div className="fx-vignette" />

            {label ? (
              <span className="t-label absolute left-3 top-3 bg-voltage-yellow px-2 py-1 text-void">{label}</span>
            ) : (
              <span className="t-label absolute left-3 top-3 bg-void/80 px-2 py-1 text-voltage-yellow tnum">
                {String(index + 1).padStart(2, "0")}
              </span>
            )}
            <span className="t-label absolute right-3 top-3 bg-void/80 px-2 py-1 text-paper/70">
              {project.niche}
            </span>

            {reel.kind === "file" && (
              <button
                type="button"
                onClick={toggleSound}
                data-cursor="link"
                className="t-label absolute bottom-3 right-3 z-10 border-2 border-paper/70 bg-void/80 px-2 py-1 text-paper transition-colors hover:bg-voltage-yellow hover:text-void"
                aria-pressed={sound}
                aria-label={sound ? "Mute preview" : "Unmute preview"}
              >
                {sound ? "SOUND ON" : "SOUND OFF"}
              </button>
            )}
          </div>
        </PixelReveal>

        <div className="border-x-[3px] border-b-[3px] border-paper bg-void p-4">
          <h3 className="t-sub text-xl text-paper">{project.client}</h3>
          {projectPlace(project) && <p className="t-label mt-2 text-paper/45">{projectPlace(project)}</p>}
          {project.metric.trim() ? (
            <p className="t-label mt-3 inline-block bg-voltage-yellow px-2 py-1 text-void tnum">{project.metric}</p>
          ) : (
            project.headline.trim() && <p className="t-body mt-3 text-sm text-paper/60">{project.headline}</p>
          )}
        </div>
      </Link>
    </article>
  );
}
