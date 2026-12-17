"use client";

import { useEffect, useState } from "react";

/**
 * Reads prefers-reduced-motion and keeps listening.
 * Returns false on the server so first paint is never gated on it.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return reduced;
}

/** True once mounted on a pointer-fine, wide-enough device. */
export function useIsDesktop(minWidth = 1024): boolean {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(
      `(min-width: ${minWidth}px) and (pointer: fine)`
    );
    const update = () => setOk(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [minWidth]);

  return ok;
}
