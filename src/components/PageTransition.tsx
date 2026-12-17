"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import Wordmark from "./Wordmark";

// Must match panel-in / panel-out in globals.css.
const COVER_MS = 360;
const REVEAL_MS = 440;
// If a click never turns into a new page (a failed or cancelled navigation),
// lift the panel anyway rather than leave the site covered.
const GIVE_UP_MS = 4000;

type Phase = "idle" | "cover" | "reveal" | "full";

/** The internal page a click is heading to, or null if it isn't one. */
function destination(e: MouseEvent): string | null {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || a.target === "_blank" || a.hasAttribute("download")) return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return null;
  if (url.pathname === location.pathname) return null; // hash or same page
  return url.pathname;
}

/**
 * Effect 12 — CLIP-PATH PANEL TRANSITIONS.
 * A red panel carrying the REC ODD mark covers the page the moment an
 * internal link is clicked, holds while the next page loads, then lifts
 * once it is in. Back and forward play the same wipe in one go.
 */
export default function PageTransition() {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const coverStart = useRef(0);
  const timer = useRef(0);
  const first = useRef(true);

  const go = (next: Phase, after?: { ms: number; then: Phase }) => {
    window.clearTimeout(timer.current);
    phaseRef.current = next;
    setPhase(next);
    if (after) timer.current = window.setTimeout(() => go(after.then), after.ms);
  };

  // Cover on click, before the next page has even been fetched.
  useEffect(() => {
    if (reduced) return;
    const onClick = (e: MouseEvent) => {
      if (!destination(e)) return;
      coverStart.current = performance.now();
      go("cover", { ms: GIVE_UP_MS, then: "reveal" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [reduced]);

  // The new page is in: lift the panel once it has finished covering.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    if (phaseRef.current === "cover") {
      const wait = Math.max(0, COVER_MS - (performance.now() - coverStart.current));
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => go("reveal"), wait);
    } else {
      // Back/forward, or a navigation that didn't start from a link click.
      go("full", { ms: COVER_MS + REVEAL_MS + 60, then: "idle" });
    }
  }, [pathname, reduced]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Every reveal clears itself once the panel has lifted.
  useEffect(() => {
    if (phase !== "reveal") return;
    const t = window.setTimeout(() => {
      if (phaseRef.current === "reveal") go("idle");
    }, REVEAL_MS + 60);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === "idle") return null;

  const cls = phase === "cover" ? "panel-cover" : phase === "reveal" ? "panel-reveal" : "panel-wipe";

  return (
    <div className="pointer-events-none fixed inset-0 z-[90]" aria-hidden="true">
      <div className={`${cls} absolute inset-0 flex items-center justify-center bg-signal-red`}>
        <Wordmark size={1.6} className="text-void" />
      </div>
    </div>
  );
}
