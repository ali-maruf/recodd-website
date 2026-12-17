"use client";

import { useEffect } from "react";

/**
 * Scroll reporting, on native scrolling. The page used to be driven by
 * Lenis smooth scroll; it now scrolls the way the visitor's own device does,
 * and this only publishes the two globals the rest of the site reads:
 * scroll velocity (shader RGB split) and direction (ticker).
 *
 * The name is kept so the layout and anything importing it stay unchanged.
 */
export default function SmoothScroll() {
  useEffect(() => {
    let lastY = window.scrollY;
    let lastT = performance.now();
    let frame = 0;
    let settle = 0;

    const read = () => {
      frame = 0;
      const y = window.scrollY;
      const t = performance.now();
      const dy = y - lastY;
      const dt = Math.max(t - lastT, 1);
      // Normalised 0..1, as Lenis reported it (about 40 px per frame = 1).
      window.__recoddVelocity = Math.min(Math.abs(dy / dt) * 16 / 40, 1);
      if (dy !== 0) window.__recoddDirection = dy > 0 ? 1 : -1;
      lastY = y;
      lastT = t;
      // Scrolling has stopped once no event arrives for a moment.
      window.clearTimeout(settle);
      settle = window.setTimeout(() => (window.__recoddVelocity = 0), 120);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(read);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(settle);
    };
  }, []);

  return null;
}

declare global {
  interface Window {
    __recoddVelocity?: number;
    __recoddDirection?: number;
  }
}
