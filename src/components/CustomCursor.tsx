"use client";

import { useEffect, useRef } from "react";
import { useIsDesktop, useReducedMotion } from "@/lib/useReducedMotion";

type Variant = "default" | "link" | "video" | "reel";

/**
 * Effect 02 — CUSTOM CURSOR.
 * Yellow pixel reticle by default. Over video it becomes a red REC dot,
 * over links it snaps to brackets [ ] around the text, over a work card it
 * grows into a muted autoplaying preview of that project's reel.
 *
 * Opt an element in with data-cursor="link|video|reel" and, for reels,
 * data-cursor-src / data-cursor-poster.
 */
export default function CustomCursor() {
  const isDesktop = useIsDesktop();
  const reduced = useReducedMotion();

  const root = useRef<HTMLDivElement>(null);
  const reticle = useRef<HTMLDivElement>(null);
  const bracketL = useRef<HTMLSpanElement>(null);
  const bracketR = useRef<HTMLSpanElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isDesktop || reduced) return;

    document.documentElement.dataset.cursor = "on";

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const trail = { x: pos.x, y: pos.y };
    let variant: Variant = "default";
    let target: HTMLElement | null = null;
    let frame = 0;
    let running = false;
    let idleFrames = 0;
    let needsResolve = false;
    let snapTimer = 0;
    // Last written values: only touch the DOM when something moved.
    let lastPointer = "";
    let lastTrail = "";
    let lastBrackets = "";

    /**
     * Which cursor applies to this element. A reel card beats the link that
     * wraps it (so it shows the preview, not brackets round the whole card);
     * an element that declares its own cursor (e.g. SOUND OFF, a CTA) beats
     * the area it sits in; a plain link inside a video area is still a link.
     */
    const resolve = (node: Element | null): [Variant, HTMLElement | null] => {
      if (!node || !(node instanceof Element)) return ["default", null];
      const declared = node.closest<HTMLElement>("[data-cursor]");
      const interactive = node.closest<HTMLElement>("a, button");

      if (declared) {
        const v = declared.dataset.cursor as Variant;
        const linkInside = interactive && interactive !== declared && declared.contains(interactive);
        if (linkInside && v === "video") return ["link", interactive];
        // A card with nothing to preview yet keeps the plain reticle rather
        // than trailing an empty frame.
        if (v === "reel" && !declared.dataset.cursorSrc && !declared.dataset.cursorPoster) return ["default", null];
        if (v === "reel" || v === "video" || v === "link") return [v, declared];
      }
      if (interactive) return ["link", interactive];
      return ["default", null];
    };

    const setVariant = ([v, el]: [Variant, HTMLElement | null]) => {
      if (v === variant && el === target) return;
      const r = root.current;
      if (!r) return;
      variant = v;
      target = el;
      r.dataset.variant = v;
      lastBrackets = "";

      // Animate the snap onto a new target; follow it instantly after that,
      // so the brackets stay glued to the element while the page scrolls.
      r.dataset.snap = "1";
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => r.removeAttribute("data-snap"), 170);

      const vid = preview.current;
      if (!vid) return;
      if (v === "reel" && el) {
        const src = el.dataset.cursorSrc ?? "";
        vid.poster = el.dataset.cursorPoster ?? "";
        if (src && vid.dataset.src !== src) {
          vid.dataset.src = src;
          vid.src = src;
        }
        if (src) {
          void vid.play().catch(() => {
            /* autoplay can be refused — the poster still shows. */
          });
        }
      } else if (!vid.paused) {
        vid.pause();
      }
    };

    const loop = () => {
      let moved = false;

      // Elements move under a still pointer while scrolling: re-check what
      // is underneath (the cursor layer is pointer-events:none, so this
      // hits the real page).
      if (needsResolve) {
        needsResolve = false;
        setVariant(resolve(document.elementFromPoint(pos.x, pos.y)));
      }
      if (target && !target.isConnected) setVariant(["default", null]);

      // Reticle + REC dot track 1:1 — a viewfinder should not lag.
      const p = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      if (p !== lastPointer) {
        lastPointer = p;
        moved = true;
        if (reticle.current) reticle.current.style.transform = p;
        if (dot.current) dot.current.style.transform = p;
      }

      // The reel preview trails; only animate it while it is visible or
      // still settling.
      const dx = pos.x - trail.x;
      const dy = pos.y - trail.y;
      if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
        trail.x += dx * 0.18;
        trail.y += dy * 0.18;
        moved = true;
      } else {
        trail.x = pos.x;
        trail.y = pos.y;
      }
      if (variant === "reel") {
        const t = `translate3d(${trail.x}px, ${trail.y}px, 0) translate(-50%, -50%)`;
        if (t !== lastTrail && preview.current) {
          lastTrail = t;
          preview.current.style.transform = t;
        }
      }

      // Brackets hug the hovered element's live box, every frame it moves.
      if (variant === "link" && target && bracketL.current && bracketR.current) {
        const b = target.getBoundingClientRect();
        const key = `${b.left}|${b.top}|${b.width}|${b.height}`;
        if (key !== lastBrackets) {
          lastBrackets = key;
          moved = true;
          const h = b.height + 10;
          const y = b.top + b.height / 2 - h / 2;
          bracketL.current.style.height = `${h}px`;
          bracketR.current.style.height = `${h}px`;
          bracketL.current.style.transform = `translate3d(${b.left - 13}px, ${y}px, 0)`;
          bracketR.current.style.transform = `translate3d(${b.right + 13 - 3}px, ${y}px, 0)`;
        }
      }

      // Go idle once nothing has changed for a moment; input wakes it.
      idleFrames = moved ? 0 : idleFrames + 1;
      if (idleFrames > 20) {
        running = false;
        return;
      }
      frame = requestAnimationFrame(loop);
    };

    const wake = () => {
      idleFrames = 0;
      if (!running) {
        running = true;
        frame = requestAnimationFrame(loop);
      }
    };

    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      setVariant(resolve(e.target as Element | null));
      wake();
    };
    const onScroll = () => {
      needsResolve = true;
      wake();
    };
    const onDown = () => root.current?.setAttribute("data-down", "1");
    const onUp = () => root.current?.removeAttribute("data-down");
    const onLeave = () => root.current?.setAttribute("data-hidden", "1");
    const onEnter = () => root.current?.removeAttribute("data-hidden");

    wake();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseenter", onEnter);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(snapTimer);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseenter", onEnter);
      delete document.documentElement.dataset.cursor;
    };
  }, [isDesktop, reduced]);

  if (!isDesktop || reduced) return null;

  return (
    <div
      ref={root}
      data-variant="default"
      className="cursor-root pointer-events-none fixed inset-0 z-[100]"
      aria-hidden="true"
    >
      {/* Pixel crosshair reticle */}
      <div ref={reticle} className="cursor-reticle fixed left-0 top-0">
        <span className="arm arm-h" />
        <span className="arm arm-v" />
        <span className="pip" />
      </div>

      {/* Red REC dot, over video */}
      <span ref={dot} className="cursor-dot fixed left-0 top-0">
        <span className="cursor-dot-square" />
        <span className="cursor-dot-label t-label">REC</span>
      </span>

      {/* Snapping brackets, over links */}
      <span ref={bracketL} className="cursor-bracket bracket-l" />
      <span ref={bracketR} className="cursor-bracket bracket-r" />

      {/* Trailing silent reel preview, over work cards */}
      <video
        ref={preview}
        className="cursor-preview fixed left-0 top-0"
        muted
        loop
        playsInline
        preload="none"
      />

      <style>{`
        .cursor-reticle { width: 34px; height: 34px; will-change: transform; }
        .cursor-reticle .arm { position: absolute; background: var(--color-voltage-yellow); }
        .cursor-reticle .arm-h { left: 0; top: 50%; width: 34px; height: 3px; margin-top: -1.5px; }
        .cursor-reticle .arm-v { top: 0; left: 50%; height: 34px; width: 3px; margin-left: -1.5px; }
        .cursor-reticle .pip { position: absolute; left: 50%; top: 50%; width: 5px; height: 5px;
          margin: -2.5px 0 0 -2.5px; background: var(--color-signal-red); }
        .cursor-root[data-down] .cursor-reticle { transform-origin: center; }
        .cursor-root[data-down] .cursor-reticle .arm { background: var(--color-signal-red); }
        .cursor-root[data-hidden] { opacity: 0; }

        .cursor-dot { display: flex; align-items: center; gap: 8px; opacity: 0;
          transition: opacity 0.14s linear; will-change: transform; }
        .cursor-dot-square { width: 14px; height: 14px; background: var(--color-signal-red);
          animation: rec-blink 1s steps(1) infinite; }
        .cursor-dot-label { color: var(--color-signal-red); }

        .cursor-preview { width: 0; height: 0; object-fit: cover; opacity: 0;
          border: 3px solid var(--color-voltage-yellow); transition: opacity 0.18s linear,
          width 0.28s var(--ease-cut), height 0.28s var(--ease-cut); will-change: transform; }

        .cursor-bracket { position: fixed; left: 0; top: 0; width: 3px; opacity: 0;
          background: var(--color-voltage-yellow); transition: opacity 0.12s linear;
          box-shadow: 0 0 0 0 transparent; }
        .cursor-bracket::before, .cursor-bracket::after {
          content: ""; position: absolute; width: 9px; height: 3px;
          background: var(--color-voltage-yellow); }
        .bracket-l::before, .bracket-r::before { top: 0; }
        .bracket-l::after, .bracket-r::after { bottom: 0; }
        .bracket-l::before, .bracket-l::after { left: 0; }
        .bracket-r::before, .bracket-r::after { right: 0; }
        .cursor-bracket { will-change: transform; }
        .cursor-root[data-snap] .cursor-bracket {
          transition: transform 0.16s var(--ease-cut), height 0.16s var(--ease-cut), opacity 0.12s linear; }
        .cursor-root[data-variant="link"] .cursor-bracket { opacity: 1; }
        .cursor-root[data-variant="link"] .cursor-reticle { opacity: 0.25; }

        .cursor-root[data-variant="video"] .cursor-reticle { opacity: 0; }
        .cursor-root[data-variant="video"] .cursor-dot { opacity: 1; }

        .cursor-root[data-variant="reel"] .cursor-preview { width: 150px; height: 266px; opacity: 1; }
        .cursor-root[data-variant="reel"] .cursor-reticle { opacity: 0; }
      `}</style>
    </div>
  );
}
