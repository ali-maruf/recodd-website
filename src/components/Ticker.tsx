"use client";

import { useEffect, useRef } from "react";
import { useContent } from "@/components/ContentProvider";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * Effect 09 — MARQUEE TICKER.
 * Infinite bar between sections. Direction flips with scroll direction,
 * so scrolling up literally rewinds the tape.
 */
export default function Ticker({
  items,
  bg = "var(--color-void)",
  fg = "var(--ink-yellow)",
  speed = 38,
}: {
  /** Defaults to the ticker words set in the admin. */
  items?: string[];
  bg?: string;
  fg?: string;
  speed?: number;
}) {
  const content = useContent();
  const words = items ?? content.ticker;
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const bar = useRef<HTMLDivElement>(null);

  // Pause off-screen tickers: three marquees animating out of view on the
  // home page is compositor work nobody sees.
  useEffect(() => {
    if (reduced) return;
    const el = track.current;
    const box = bar.current;
    if (!el || !box) return;
    const io = new IntersectionObserver(([e]) => {
      el.style.animationPlayState = e.isIntersecting ? "running" : "paused";
    });
    io.observe(box);
    return () => io.disconnect();
  }, [reduced]);

  useEffect(() => {
    if (reduced) return;
    const el = track.current;
    if (!el) return;

    let dir = 1;
    const onScroll = () => {
      const d = window.__recoddDirection ?? 1;
      if (d !== 0 && d !== dir) {
        dir = d;
        el.style.animationDirection = dir === 1 ? "normal" : "reverse";
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reduced]);

  // Duplicated once so the -50% loop is seamless.
  const run = [...words, ...words, ...words, ...words];

  return (
    <div
      ref={bar}
      // A ticker painted red or yellow keeps black type in day mode too.
      className={`relative w-full overflow-hidden border-y-[3px] border-paper/90 py-3 ${bg === "var(--color-void)" ? "" : "keep-night"}`}
      style={{ background: bg }}
      /* Decorative: the same words appear as real content elsewhere. */
      aria-hidden="true"
    >
      <div
        ref={track}
        className="flex w-max items-center whitespace-nowrap will-change-transform"
        style={
          reduced
            ? undefined
            : {
                animation: `marquee-run ${speed}s linear infinite`,
              }
        }
      >
        {[...run, ...run].map((item, i) => (
          <span key={i} className="flex items-center">
            <span
              className="t-label px-6"
              style={{ color: fg, fontSize: "0.8125rem" }}
            >
              {item}
            </span>
            <span
              className="block h-2 w-2"
              style={{ background: "var(--color-signal-red)" }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}
