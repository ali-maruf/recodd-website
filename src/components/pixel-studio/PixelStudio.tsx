"use client";

import { useEffect, useRef } from "react";
import { mountStudio, type StudioPhase } from "./studio.js";
import "./studio.css";

/**
 * The pixel-art studio scene. The server and the first client render both
 * output only the container with the fallback line; the scene is built after
 * mount and removed again on unmount, so hydration never sees it.
 *
 * onPhase hears the launch scene move along (brief, write, design, build,
 * live), so the job ticket beside the scene can follow it.
 */
export default function PixelStudio({ onPhase }: { onPhase?: (phase: StudioPhase) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const phaseRef = useRef(onPhase);
  phaseRef.current = onPhase;

  useEffect(() => {
    if (!container.current) return;
    const studio = mountStudio(container.current, { onPhase: (phase: StudioPhase) => phaseRef.current?.(phase) });
    // Stops every timer and listener, and restores the fallback.
    return () => studio.destroy();
  }, []);

  return (
    // The studio keeps its night colours in day mode: it is a lit room seen
    // through a window, and its canvas is drawn in fixed colours.
    <div ref={container} className="keep-night bg-void text-paper">
      <p className="t-body text-paper/70">
        The studio floor is an animated pixel-art scene with four fictional characters. It needs JavaScript. Everything
        else on this page works without it.
      </p>
    </div>
  );
}
