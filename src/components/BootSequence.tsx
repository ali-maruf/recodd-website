"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/\\|<>*#%&@";
const WORD = "REC ODD STUDIOS";
const KEY = "recodd:booted";

type Phase = "counting" | "flash" | "wipe" | "done";

/**
 * Effect 01 — BOOT SEQUENCE.
 * Black screen, yellow pixel counter 000 -> 100, scrambling wordmark,
 * hard red flash, horizontal shutter wipe into the hero.
 * Runs once per session so repeat navigation is not punished.
 */
export default function BootSequence() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("counting");
  const [count, setCount] = useState(0);
  const [word, setWord] = useState("               ");
  const [active, setActive] = useState(true);
  const raf = useRef<number | undefined>(undefined);

  // Skip entirely if already booted this session.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY) === "1") {
        setActive(false);
        document.documentElement.dataset.booted = "1";
      }
    } catch {
      /* sessionStorage can throw in private mode — boot anyway. */
    }
  }, []);

  useEffect(() => {
    if (!active) return;

    document.body.style.overflow = "hidden";

    const finish = () => {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {
        /* ignore */
      }
      document.documentElement.dataset.booted = "1";
      document.body.style.overflow = "";
      setPhase("done");
      window.dispatchEvent(new CustomEvent("recodd:booted"));
    };

    if (reduced) {
      const t = setTimeout(finish, 420);
      return () => {
        clearTimeout(t);
        document.body.style.overflow = "";
      };
    }

    const start = performance.now();
    const DURATION = 1700;

    const tick = (now: number) => {
      const p = Math.min((now - start) / DURATION, 1);
      // Ease-out so the last digits crawl — feels like a real load.
      const eased = 1 - Math.pow(1 - p, 2.2);
      setCount(Math.round(eased * 100));

      const resolved = Math.floor(eased * WORD.length);
      setWord(
        WORD.split("")
          .map((ch, i) => {
            if (i < resolved || ch === " ") return ch;
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          })
          .join("")
      );

      if (p < 1) {
        raf.current = requestAnimationFrame(tick);
      } else {
        setWord(WORD);
        setPhase("flash");
        setTimeout(() => setPhase("wipe"), 130);
        setTimeout(finish, 830);
      }
    };

    raf.current = requestAnimationFrame(tick);

    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      document.body.style.overflow = "";
    };
  }, [active, reduced]);

  if (!active || phase === "done") return null;

  const pad = String(count).padStart(3, "0");

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-void"
      role="status"
      aria-live="polite"
      aria-label={`Loading ${pad} percent`}
      style={{
        background: phase === "flash" ? "var(--color-signal-red)" : "var(--color-void)",
      }}
    >
      {/* Shutter wipe: two panels retracting from the centre line. */}
      {phase === "wipe" && (
        <>
          <span
            className="absolute inset-x-0 top-0 bg-void"
            style={{ height: "50%", animation: "shutter-up 0.62s var(--ease-cut) forwards" }}
          />
          <span
            className="absolute inset-x-0 bottom-0 bg-void"
            style={{ height: "50%", animation: "shutter-down 0.62s var(--ease-cut) forwards" }}
          />
        </>
      )}

      {phase !== "wipe" && (
        <div className="relative flex flex-col items-center gap-6 px-6">
          <span
            className="t-display tnum block text-center"
            style={{
              fontSize: "clamp(5rem, 22vw, 16rem)",
              color: phase === "flash" ? "var(--color-void)" : "var(--color-voltage-yellow)",
            }}
          >
            {pad}
          </span>
          <span
            className="t-pixel tnum text-center"
            style={{
              fontSize: "clamp(0.75rem, 3.2vw, 1.25rem)",
              letterSpacing: "0.3em",
              color: phase === "flash" ? "var(--color-void)" : "var(--color-paper)",
              whiteSpace: "pre",
            }}
          >
            {word}
          </span>
          <span className="t-label text-paper/40">LOADING FOOTAGE</span>
        </div>
      )}
    </div>
  );
}
