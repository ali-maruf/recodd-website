"use client";

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * Effect 07 — PIXEL DISSOLVE.
 * Wraps any visual and reveals it by clearing a randomised grid of solid
 * blocks — never a fade. The visual itself is always in the page; reduced
 * motion and anything already on screen at load simply show it.
 */
export default function PixelReveal({
  children,
  cols = 10,
  rows = 14,
  duration = 700,
  colour = "var(--color-void)",
  className = "",
}: {
  children: ReactNode;
  cols?: number;
  rows?: number;
  duration?: number;
  colour?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  // The blocks are an extra, never a gate. Nothing is covered in the server
  // HTML, and after mount only a visual that is still below the fold gets
  // them, so a slow or blocked script can never leave a black frame.
  const [armed, setArmed] = useState(false);
  const [revealed, setRevealed] = useState(false);
  // Once every block has cleared, the grid is dead weight (up to 144
  // elements per card) — unmount it.
  const [done, setDone] = useState(false);

  // Stable random order per instance so blocks clear in a scatter.
  const order = useMemo(() => {
    const n = cols * rows;
    const arr = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [cols, rows]);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setArmed(true);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setRevealed(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    // Safety net: never hold the cover for long, whatever the observer does.
    const t = window.setTimeout(() => setRevealed(true), 4000);
    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, [reduced]);

  useEffect(() => {
    if (!revealed || done) return;
    const t = window.setTimeout(() => setDone(true), duration + 120);
    return () => window.clearTimeout(t);
  }, [revealed, done, duration]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      {children}

      {armed && !reduced && !done && (
        <div
          className="pointer-events-none absolute inset-0 grid"
          aria-hidden="true"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridTemplateRows: `repeat(${rows}, 1fr)`,
          }}
        >
          {order.map((slot, i) => (
            <span
              key={i}
              style={{
                background: colour,
                opacity: revealed ? 0 : 1,
                transition: `opacity 1ms linear ${
                  revealed ? (slot / order.length) * duration : 0
                }ms`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
