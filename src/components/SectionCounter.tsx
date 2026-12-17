"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * Effect 11 — STICKY SECTION COUNTERS.
 * A giant pinned pixel numeral that swaps as each [data-section] passes
 * the middle of the viewport. One instance per page.
 */
export default function SectionCounter() {
  const reduced = useReducedMotion();
  const [current, setCurrent] = useState<{ n: string; label: string } | null>(null);

  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-section]")
    );
    if (!sections.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        // The section owning the middle band of the viewport wins.
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const el = visible.target as HTMLElement;
        setCurrent({
          n: el.dataset.section ?? "",
          label: el.dataset.sectionLabel ?? "",
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.01, 0.5] }
    );

    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  if (!current || !current.n) return null;

  return (
    <div
      // Only on screens wide enough to have empty margin beside the content
      // (max width 1600px + padding) — otherwise it sits on top of the page.
      className="pointer-events-none fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 select-none min-[1700px]:block"
      aria-hidden="true"
    >
      <span
        key={current.n}
        className="t-logo tnum block leading-none text-paper/10"
        style={{
          fontSize: "clamp(4rem, 9vw, 9rem)",
          animation: reduced ? undefined : "counter-swap 0.4s var(--ease-cut) both",
        }}
      >
        {current.n}
      </span>
      <span className="t-label mt-2 block text-paper/25">{current.label}</span>
    </div>
  );
}
