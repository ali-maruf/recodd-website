"use client";

import { useEffect, useRef } from "react";

/**
 * KINETIC HEADLINE.
 * Each word rises out of its own slot, one after another, and the marked word
 * gets a yellow block wiped in behind it, like a poster being pasted up.
 *
 * The words are in the server HTML from the first byte; CSS only moves them.
 * A headline below the fold is held until it scrolls into view (the hold is
 * added by script, so without script it just plays on load). With reduced
 * motion, or no CSS animation at all, the headline simply sits there.
 */
export default function KineticHeadline({
  text,
  mark,
  delay = 0,
}: {
  text: string;
  /** A word to highlight, matched case-insensitively. */
  mark?: string;
  /** Milliseconds before the first word moves. */
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const words = text.trim().split(/\s+/);
  const marked = mark ? words.findIndex((w) => w.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase() === mark.toLowerCase()) : -1;

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver !== "function") return;
    const box = node.getBoundingClientRect();
    // Already on screen at load: let it play as it is.
    if (box.top < window.innerHeight && box.bottom > 0) return;
    node.classList.add("kh-hold");
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        node.classList.remove("kh-hold");
        // Restart from the first frame now that it can be seen.
        node.classList.add("kh-replay");
        io.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className="kh" style={{ "--kh-delay": `${delay}ms` } as React.CSSProperties}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span className={`kh-slot${i === marked ? " kh-mark" : ""}`} style={{ "--i": i } as React.CSSProperties}>
            <span className="kh-word">
              {word}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}
