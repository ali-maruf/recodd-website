"use client";

import { useEffect } from "react";
import { closeAudio, play, type Sfx } from "@/lib/sfx";

/**
 * One listener for the whole document: a click on a link, a button or a
 * summary plays the click sound (or the one named in data-sfx). Typing,
 * scrolling and hovering never reach it, and form fields are skipped.
 * Success sounds are not played here: they are played by the code that
 * knows an action actually succeeded.
 *
 * Elements that make their own sound (the game controls) carry
 * data-sfx="none".
 */
export default function SoundBridge() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("a[href], button, summary, [role='tab'], [data-sfx]");
      if (!el || (el as HTMLButtonElement).disabled) return;
      const name = (el as HTMLElement).dataset.sfx;
      if (name === "none") return;
      // The sound switch plays its own confirmation.
      if (el.getAttribute("aria-label") === "Sound effects") return;
      play((name as Sfx) || "click");
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("pagehide", closeAudio);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pagehide", closeAudio);
    };
  }, []);
  return null;
}
