/** Types for studio.js, which is plain JavaScript shared with the standalone preview. */
export type StudioController = {
  destroy: () => void;
  setMovementPaused: (paused: boolean) => void;
  setPopupsMuted: (muted: boolean) => void;
  setUpdatesPaused: (paused: boolean) => void;
  setStatusOpen: (open: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  /** Taps a character (they say hello) or a hotspot (it reacts). */
  poke: (id: string) => void;
};

export type StudioPhase = "brief" | "write" | "design" | "build" | "live";

export function mountStudio(root: HTMLElement, options?: { onPhase?: (phase: StudioPhase) => void } & Record<string, unknown>): StudioController;
