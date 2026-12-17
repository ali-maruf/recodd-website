/** Types for walk.js, plain JavaScript like the pixel studio it draws from. */
export const ROOM_W: number;
export const SCENE_H: number;
export const WORLD_W: number;
export const STAGES: readonly ["brief", "words", "design", "build", "live"];

export function storyAt(progress: number): { stage: number; walk: number; work: number };
export function cameraCentre(progress: number): number;
/** The big screen in Live, in world pixels. */
export const LIVE_SCREEN: { x: number; y: number; w: number; h: number };
/** How far the real project has grown out of the Live screen, 0 to 1. */
export function liveReveal(progress: number): number;

export function createWalk(
  canvas: HTMLCanvasElement,
  options: { makeCanvas: (w: number, h: number) => HTMLCanvasElement; family?: string }
): {
  /** Draws the scene at a progress from 0 to 1; width is the camera's view in scene pixels. */
  draw: (progress: number, timeMs: number, view: { width: number; centre?: number; animate?: boolean }) => { left: number };
};
