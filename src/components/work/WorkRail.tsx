"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useContent } from "@/components/ContentProvider";
import { initGsap } from "@/lib/gsap";
import { useIsDesktop, useReducedMotion } from "@/lib/useReducedMotion";
import ReelCard from "@/components/ReelCard";
import GlitchText from "@/components/GlitchText";
import SiteCard from "@/components/SiteCard";
import { isPublished, isSiteProject } from "@/lib/work";

/**
 * Effect 06 — HORIZONTAL WORK RAIL.
 * On desktop the page is pinned and vertical scroll drives the rail
 * sideways. On mobile (and with reduced motion) it degrades to a normal
 * swipeable row, which is the better interaction there anyway.
 */
export default function WorkRail() {
  const content = useContent();
  const { work } = content;
  const [filter, setFilter] = useState("ALL");

  const pin = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const isDesktop = useIsDesktop();
  const reduced = useReducedMotion();
  const horizontal = isDesktop && !reduced;

  const published = useMemo(() => work.projects.filter(isPublished), [work.projects]);
  // Only offer a filter that has something behind it.
  const filters = useMemo(
    () => work.filters.filter((f) => f === "ALL" || published.some((p) => p.niche === f)),
    [work.filters, published]
  );

  const projects = useMemo(
    () => (filter === "ALL" ? published : published.filter((p) => p.niche === filter)),
    [filter, published]
  );

  useEffect(() => {
    if (!horizontal) return;
    const section = pin.current;
    const el = track.current;
    if (!section || !el) return;

    const { gsap, ScrollTrigger } = initGsap();

    const ctx = gsap.context(() => {
      const distance = () => Math.max(0, el.scrollWidth - window.innerWidth + 96);

      const tween = gsap.to(el, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    }, section);

    // The rail length changes with the filter — recalculate.
    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, [horizontal, projects.length]);

  return (
    <>
      {/* FILTERS — only once there is more than one kind of work to sort. */}
      {filters.length > 2 && (
      <div className="sticky top-[4.5rem] z-50 border-b-[3px] border-paper bg-void/95 md:top-[5.6rem]">
        <div
          className="no-bar mx-auto flex max-w-[1600px] items-center gap-2 overflow-x-auto px-4 py-4 md:px-6"
          role="group"
          aria-label="Filter projects by industry"
        >
          {filters.map((f) => {
            const active = f === filter;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={active}
                data-cursor="link"
                className={`t-label shrink-0 border-[3px] px-4 py-2.5 transition-colors ${
                  active
                    ? "border-voltage-yellow bg-voltage-yellow text-void"
                    : "border-paper/30 bg-transparent text-paper/65 hover:border-paper hover:text-paper"
                }`}
              >
                {f}
              </button>
            );
          })}
          <span className="t-label ml-auto hidden shrink-0 pl-6 text-paper/35 tnum md:block">
            {String(projects.length).padStart(2, "0")} RESULTS
          </span>
        </div>
      </div>
      )}

      {/* RAIL */}
      {/* Wrapper is required: the pin reparents <section> into a pin-spacer,
          and React removes a deleted subtree's topmost host node before any
          effect cleanup runs. Keeping a stable div here means React never
          tries to remove the reparented node. See ScrubSection. */}
      <div>
        <section
          ref={pin}
          data-rail=""
          className="relative bg-void"
          data-section="02"
          data-section-label="THE WORK"
          aria-labelledby="rail-title"
        >
        <div
          className={
            horizontal
              // pt clears the fixed nav + filter bar above the pinned rail.
              ? "flex h-full items-center pt-24"
              : "no-bar flex snap-x snap-mandatory items-center overflow-x-auto py-14"
          }
        >
          <div
            ref={track}
            className="flex items-center gap-6 px-4 will-change-transform md:gap-10 md:px-6"
          >
            {/* Intro panel rides at the head of the rail. */}
            <div className="w-[min(26rem,78vw)] shrink-0 snap-start">
              <p className="t-label mb-4 text-voltage-yellow">{work.eyebrow}</p>
              <h1
                id="rail-title"
                className="t-display text-paper"
                style={{ fontSize: "clamp(2.6rem, 6vw, 5.5rem)" }}
              >
                <GlitchText text={work.title} />
              </h1>
              <p className="t-body mt-5 text-paper/55">
                {horizontal ? work.sub : "Swipe. Tap to open a project."}
              </p>
              <p className="t-label mt-8 flex items-center gap-3 text-paper/35">
                <span className="pixel-arrow rotate-[-90deg] text-signal-red" aria-hidden="true" />
                {horizontal ? "SCROLL TO SEE MORE" : "SWIPE"}
              </p>
            </div>

            {projects.map((p, i) => (
              <div key={p.slug} className="snap-start">
                {isSiteProject(p) ? (
                  <SiteCard project={p} index={i} className="w-[min(34rem,84vw)] shrink-0" />
                ) : (
                  <ReelCard project={p} index={i} />
                )}
              </div>
            ))}

            {projects.length === 0 && (
              <p className="t-label w-[20rem] shrink-0 text-paper/40">
                NO PROJECTS IN THIS CATEGORY YET.
              </p>
            )}

            {/* Tail panel */}
            <div className="w-[min(22rem,72vw)] shrink-0 snap-start border-[3px] border-signal-red bg-signal-red p-8">
              <h2 className="t-display text-void" style={{ fontSize: "clamp(2rem, 4vw, 3.4rem)" }}>
                YOUR TURN
              </h2>
              <p className="t-body mt-4 text-void/80">
                A fixed-price website, live within a week once your content is ready (Flagship: two weeks).
              </p>
              <a
                href="/book"
                data-cursor="link"
                className="t-label mt-8 inline-block border-[3px] border-void bg-void px-5 py-3 text-voltage-yellow"
              >
                [ GET A QUOTE ]
              </a>
            </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
