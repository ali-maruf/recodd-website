/**
 * REC ODD: AFTER HOURS — the pieces every level shares.
 *
 * The game draws into the garden's own low-resolution canvas (one canvas
 * pixel is three to five screen pixels), inside the rectangle that Snake
 * has always used. Levels 2 and 3 live in their own files and are only
 * downloaded when a player reaches them.
 */

/** The playing area, in canvas pixels. */
export type Arena = { x: number; y: number; w: number; h: number };

/** Held keys, plus one-shot presses that the level consumes. */
export type Input = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  /** Attack in level 2, shield in level 3. Cleared by the level once read. */
  action: boolean;
  /** Up pressed this frame (jumps fire once per press). */
  jump: boolean;
};

/** One button on the name plate under the game. */
export type UiButton = { id: string; label: string; wide?: boolean; disabled?: boolean };
export type Ui = { line: string; buttons: UiButton[] };

/** What a level module hands back to the garden. */
export interface Stage {
  update(dt: number, input: Input): void;
  draw(ctx: CanvasRenderingContext2D): void;
  ui(): Ui;
  press(id: string): void;
  /** The arena may change size when the window does. */
  resize(arena: Arena): void;
  /** Local checks only: read and nudge the level's state. */
  debug?: Record<string, (...args: number[]) => unknown>;
}

export type StageOptions = {
  arena: Arena;
  reduced: boolean;
  night: boolean;
  /** Fight to start at (level 2) or "boss" checkpoint (level 3). */
  checkpoint: number;
  save: (checkpoint: number) => void;
  complete: () => void;
};

// ------------------------------------------------------------------ saving
export type Progress = { unlocked: 1 | 2 | 3; fight: number; boss: boolean; won: boolean };
const SAVE_KEY = "recodd:after-hours";
const FRESH: Progress = { unlocked: 1, fight: 0, boss: false, won: false };

export function loadProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!raw || typeof raw !== "object") return { ...FRESH };
    const unlocked = [1, 2, 3].includes(raw.unlocked) ? raw.unlocked : 1;
    return {
      unlocked,
      fight: Math.max(0, Math.min(4, Number(raw.fight) || 0)),
      boss: Boolean(raw.boss),
      won: Boolean(raw.won),
    };
  } catch {
    return { ...FRESH };
  }
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(p));
  } catch {
    /* progress lasts for this visit only */
  }
}

export function resetProgress(): Progress {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* nothing stored */
  }
  return { ...FRESH };
}

// --------------------------------------------------------------- pixel font
// 3 x 5 glyphs, rows top to bottom, "1" = ink.
const GLYPHS: Record<string, string> = {
  A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110",
  E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101",
  I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111",
  M: "101111111101101", N: "110101101101101", O: "010101101101010", P: "110101110100100",
  Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
  U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101",
  Y: "101101010010010", Z: "111001010100111",
  "0": "111101101101111", "1": "010110010010111", "2": "110001010100111", "3": "110001010001110",
  "4": "101101111001001", "5": "111100110001110", "6": "011100111101111", "7": "111001010010010",
  "8": "111101111101111", "9": "111101111001110",
  ".": "000000000000010", ",": "000000000010100", "!": "010010010000010", "?": "110001010000010",
  ":": "000010000010000", "'": "010010000000000", "-": "000000111000000", "/": "001001010100100",
  "%": "101001010100101", "+": "000010111010000", "(": "001010010010001", ")": "100010010010100",
  '"': "101101000000000", "<": "001010100010001", ">": "100010001010100", "^": "010101000000000",
  "*": "000101010101000", "#": "101111101111101", " ": "000000000000000",
};

export const textWidth = (s: string, scale = 1) => (s.length * 4 - 1) * scale;

export function drawText(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  colour: string,
  scale = 1,
  shadow?: string
) {
  const up = s.toUpperCase();
  const pass = (c: string, ox: number, oy: number) => {
    ctx.fillStyle = c;
    for (let i = 0; i < up.length; i++) {
      const g = GLYPHS[up[i]] ?? GLYPHS["?"];
      for (let b = 0; b < 15; b++) {
        if (g[b] !== "1") continue;
        ctx.fillRect(Math.round(x + ox + (i * 4 + (b % 3)) * scale), Math.round(y + oy + Math.floor(b / 3) * scale), scale, scale);
      }
    }
  };
  if (shadow) pass(shadow, scale, scale);
  pass(colour, 0, 0);
}

/** Centred text, wrapped to the width given. Returns the height used. */
export function drawCentred(
  ctx: CanvasRenderingContext2D,
  s: string,
  cx: number,
  y: number,
  maxW: number,
  colour: string,
  scale = 1,
  shadow?: string
) {
  const words = s.toUpperCase().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const tryLine = line ? `${line} ${w}` : w;
    if (textWidth(tryLine, scale) > maxW && line) {
      lines.push(line);
      line = w;
    } else line = tryLine;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => drawText(ctx, l, Math.round(cx - textWidth(l, scale) / 2), y + i * 7 * scale, colour, scale, shadow));
  return lines.length * 7 * scale;
}

/** A framed health bar with a name over it. */
export function drawBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  value: number,
  colour: string,
  label?: string,
  alignRight = false
) {
  if (label) drawText(ctx, label, alignRight ? x + w - textWidth(label) : x, y, "#fff7e6", 1, "#3a2238");
  const by = label ? y + 7 : y;
  ctx.fillStyle = "#3a2238";
  ctx.fillRect(x, by, w, 5);
  ctx.fillStyle = "#fff7e6";
  ctx.fillRect(x + 1, by + 1, w - 2, 3);
  const fill = Math.max(0, Math.round((w - 2) * Math.max(0, Math.min(1, value))));
  ctx.fillStyle = colour;
  ctx.fillRect(alignRight ? x + w - 1 - fill : x + 1, by + 1, fill, 3);
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/**
 * The player's fighter, also drawn by the garden for the moment the snake
 * turns into it. Feet at (x, y), facing 1 (right) or -1 (left).
 * The snake's white body becomes the limbs, its head the helmet (red eyes
 * become the visor) and its tail the red scarf.
 */
export function drawFighter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: number,
  pose: "idle" | "walk" | "jump" | "block" | "attack" | "hurt" | "win",
  t: number
) {
  const fx = (dx: number) => Math.round(x + dx * facing - (facing < 0 ? 1 : 0));
  const R = (dx: number, dy: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    const left = facing > 0 ? fx(dx) : fx(dx + w - 1);
    ctx.fillRect(left, Math.round(y + dy), w, h);
  };
  const ink = "#000000";
  const body = pose === "hurt" ? "#ffd3e3" : "#ffffff";
  const crouch = pose === "block" ? 3 : 0;
  const step = pose === "walk" ? (Math.floor(t / 120) % 2 ? 1 : -1) : 0;

  // Scarf (the tail), streaming behind.
  const wave = Math.floor(t / 150) % 2;
  R(-6, -13 + crouch + wave, 4, 2, "#e0162b");
  R(-8, -12 + crouch - wave, 3, 2, "#e0162b");
  R(-3, -12 + crouch, 4, 2, "#e0162b");
  // Legs.
  if (pose === "jump") {
    R(-2, -5, 2, 3, ink);
    R(1, -6, 2, 3, ink);
    R(-2, -5, 1, 2, body);
    R(1, -6, 1, 2, body);
  } else {
    R(-2 + step, -5 + crouch, 2, 5 - crouch, ink);
    R(1 - step, -5 + crouch, 2, 5 - crouch, ink);
    R(-2 + step, -5 + crouch, 1, 4 - crouch, body);
    R(1 - step, -5 + crouch, 1, 4 - crouch, body);
  }
  // Torso.
  R(-3, -11 + crouch, 6, 7, ink);
  R(-2, -10 + crouch, 4, 5, body);
  // Arms.
  if (pose === "attack") {
    R(2, -9 + crouch, 7, 3, ink);
    R(3, -8 + crouch, 5, 1, body);
    R(8, -10 + crouch, 3, 4, ink);
    R(8, -9 + crouch, 2, 2, "#ffe36e");
  } else if (pose === "block") {
    R(2, -11 + crouch, 3, 7, ink);
    R(3, -10 + crouch, 1, 5, body);
  } else if (pose === "win") {
    R(2, -16, 2, 6, ink);
    R(2, -15, 1, 4, body);
  } else {
    R(2, -10 + crouch + (step ? 1 : 0), 2, 5, ink);
    R(2, -9 + crouch + (step ? 1 : 0), 1, 3, body);
  }
  // Helmet (the head) with the red visor.
  R(-3, -17 + crouch, 7, 6, ink);
  R(-2, -16 + crouch, 5, 4, body);
  R(0, -15 + crouch, 3, 1, "#e0162b");
}

/** A garden-coloured backdrop for the arena: the lawn under a night or day sky. */
export const ARENA = {
  day: { sky: "#cfeeff", far: "#b5e4bb", ground: "#74cd6e", groundDark: "#57b35a", line: "#3a2238" },
  night: { sky: "#1f1d40", far: "#2e4a44", ground: "#2f6a46", groundDark: "#245539", line: "#f7eedb" },
};
