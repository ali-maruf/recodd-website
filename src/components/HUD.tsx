"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useContent } from "@/components/ContentProvider";

const SCENES: Record<string, { scene: string; slate: string }> = {
  "/": { scene: "01", slate: "HOME" },
  "/websites": { scene: "02", slate: "WEBSITES" },
  "/work": { scene: "04", slate: "WORK" },
  "/services": { scene: "05", slate: "VIDEO" },
  "/studio": { scene: "06", slate: "STUDIO" },
  "/contact": { scene: "07", slate: "CONTACT" },
  "/book": { scene: "00", slate: "QUOTE" },
};

function sceneFor(path: string) {
  if (SCENES[path]) return SCENES[path];
  if (path.startsWith("/work/")) return { scene: "04", slate: "CASE STUDY" };
  return { scene: "00", slate: "REC ODD" };
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/**
 * Effect 10 — LIVE HUD.
 * Fixed broadcast furniture on every page: blinking REC dot, running
 * timecode, the current route as a scene slate, and Sydney local time.
 */
export default function HUD() {
  const content = useContent();
  const pathname = usePathname();
  // The scene slate is filled in after mount. A page's static HTML can be
  // regenerated on the server without the visitor's path (after an admin
  // save, for example), which used to bake "SCENE 00 / REC ODD" into the
  // home page and then fail hydration when the browser computed "01 / HOME".
  // Rendering it empty on both sides and filling it on the client removes
  // the disagreement instead of hiding it.
  const [here, setHere] = useState<{ scene: string; slate: string } | null>(null);
  useEffect(() => setHere(sceneFor(pathname)), [pathname]);

  // The timecode ticks 25 times a second. Writing it straight into the text
  // node (instead of React state) avoids 25 re-renders a second.
  const tcRef = useRef<HTMLSpanElement>(null);
  const [sydney, setSydney] = useState("--:--");

  useEffect(() => {
    const started = performance.now();
    let last = "";

    const tick = () => {
      const el = tcRef.current;
      // Hidden below md (display:none): skip the work entirely.
      if (!el || el.offsetParent === null) return;
      const elapsed = performance.now() - started;
      const totalFrames = Math.floor(elapsed / (1000 / 25)); // 25fps, PAL.
      const frames = totalFrames % 25;
      const totalSeconds = Math.floor(totalFrames / 25);
      const tc = `${pad(Math.floor(totalSeconds / 3600))}:${pad(
        Math.floor(totalSeconds / 60) % 60
      )}:${pad(totalSeconds % 60)}:${pad(frames)}`;
      if (tc !== last) {
        last = tc;
        el.textContent = tc;
      }
    };

    const clock = () => {
      setSydney(
        new Intl.DateTimeFormat("en-AU", {
          timeZone: "Australia/Sydney",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date())
      );
    };

    clock();
    const a = setInterval(tick, 40);
    const b = setInterval(clock, 15_000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[55] hidden select-none md:block"
      aria-hidden="true"
    >
      {/* A solid strip behind the top readouts, covering the gap the nav leaves
          above itself (md:top-8), so the page never shows through above the
          bar while it scrolls. A little taller than the gap: the extra tucks
          under the nav, which leaves no hairline between the two. */}
      <div className="absolute inset-x-0 top-0 h-10 bg-void" />

      {/* TOP LEFT — REC state + timecode */}
      <div className="absolute left-5 top-2.5 flex items-center gap-3">
        <span className="rec-dot block h-3 w-3 bg-signal-red" />
        <span className="t-label text-signal-red">REC</span>
        <span ref={tcRef} className="t-label tnum text-paper/70">
          00:00:00:00
        </span>
      </div>

      {/* TOP RIGHT — battery + ISO readouts */}
      <div className="absolute right-5 top-2.5 flex items-center gap-4">
        <span className="t-label text-paper/45">ISO 800</span>
        <span className="t-label text-paper/45">f/1.4</span>
        <span className="t-label text-paper/45">25P</span>
        <span className="flex items-center gap-1.5">
          <span className="flex h-3 w-6 items-center gap-[2px] border-2 border-paper/50 px-[2px]">
            <i className="block h-[4px] w-[4px] bg-voltage-yellow" />
            <i className="block h-[4px] w-[4px] bg-voltage-yellow" />
            <i className="block h-[4px] w-[4px] bg-paper/20" />
          </span>
          <span className="t-label text-paper/45">68%</span>
        </span>
      </div>

      {/* BOTTOM LEFT — scene slate */}
      <div className="absolute bottom-5 left-5 flex items-end gap-3">
        {here && (
          <>
            <span className="t-label bg-voltage-yellow px-2 py-1 text-void">SCENE {here.scene}</span>
            <span className="t-label text-paper/45">{here.slate}</span>
          </>
        )}
      </div>

      {/* BOTTOM RIGHT — Sydney local */}
      <div className="absolute bottom-5 right-5 flex items-center gap-3">
        <span className="t-label text-paper/45">
          {content.site.baseCity.toUpperCase()} {content.site.baseState}
        </span>
        <span className="t-label tnum text-voltage-yellow">{sydney} SYDNEY TIME</span>
      </div>
    </div>
  );
}
