"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { onModeChange } from "@/lib/mode";

/**
 * HOME HERO BACKDROP: A GAME OF TETRIS THAT PLAYS ITSELF.
 *
 * One board across the hero, the seven standard pieces, real collision,
 * rotation and locking. A small automated player looks at each new piece,
 * picks a placement that keeps the stack flat and fills gaps (the
 * El-Tetris weighting), then walks it there: a short pause to decide,
 * one rotation or one sideways step at a time, then a soft drop. It never
 * places a piece directly. Now and then it settles for its second or
 * third idea, so it reads as someone playing, not a solver.
 *
 * Gravity follows the classic NES table and speeds up a level for every
 * hundred cells cleared (ten lines on a standard ten-wide board), capped
 * so the backdrop stays calm. Full rows light up once, disappear, and the
 * rows above settle. On game over it waits, then quietly starts again.
 *
 * Decorative only: hidden from assistive tech, never takes a click, silent,
 * paused off screen, in a background tab or from its own switch, and a
 * single still board under reduced motion.
 */

type Cells = [number, number][];

// Spawn orientation of each piece, as [x, y] cells. Order: I O T S Z J L.
const BASE: Cells[] = [
  [[0, 1], [1, 1], [2, 1], [3, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1]],
  [[2, 0], [0, 1], [1, 1], [2, 1]],
];
const BOX = [4, 2, 3, 3, 3, 3, 3];

/** The four rotation states of every piece, turned inside its own box. */
const ROTATIONS: Cells[][] = BASE.map((cells, i) => {
  const n = BOX[i];
  const states: Cells[] = [cells];
  for (let r = 1; r < 4; r++) states.push(states[r - 1].map(([x, y]) => [n - 1 - y, x]) as Cells);
  return i === 1 ? [cells, cells, cells, cells] : states;
});

// NES frames per row at 60fps, levels 0 to 9. Capped at level 7 (217 ms).
const FRAMES = [48, 43, 38, 33, 28, 23, 18, 13, 8, 6];
const MAX_LEVEL = 7;
const gravityMs = (level: number) => (FRAMES[Math.min(level, MAX_LEVEL)] * 1000) / 60;

// El-Tetris weights.
const W = { height: -4.5, rows: 3.42, rowT: -3.22, colT: -9.35, holes: -7.9, wells: -3.39 };

const PALETTE = {
  night: ["#ff1a1a", "#ffe800", "#fafafa", "#6b6b6b", "#3a3a3a", "#ff1a1a", "#fafafa"],
  day: ["#e3192b", "#f2c500", "#121110", "#8a8170", "#c9bfa9", "#e3192b", "#121110"],
};

type Piece = { kind: number; rot: number; x: number; y: number };
type Phase = "think" | "move" | "drop" | "lock" | "clear" | "over";

const rand = (n: number) => Math.floor(Math.random() * n);

export default function HeroBlocks() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  useEffect(() => {
    try {
      const p = localStorage.getItem("recodd:hero-motion") === "paused";
      setPaused(p);
      pausedRef.current = p;
    } catch {
      /* default: moving */
    }
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;

    let cell = 28;
    let cols = 0;
    let rows = 0;
    let grid: number[][] = [];
    let piece: Piece | null = null;
    let target: { rot: number; x: number } | null = null;
    let phase: Phase = "think";
    let phaseAt = 0;
    let fallAt = 0;
    let moveAt = 0;
    let clearing: number[] = [];
    let cleared = 0;
    let level = 0;
    let bag: number[] = [];
    let raf = 0;
    let onScreen = true;
    let dirty = true;
    let day = document.documentElement.dataset.mode === "day";

    const cellsOf = (p: Piece) => ROTATIONS[p.kind][p.rot];
    const fits = (kind: number, rot: number, x: number, y: number) =>
      ROTATIONS[kind][rot].every(([cx, cy]) => {
        const gx = x + cx;
        const gy = y + cy;
        return gx >= 0 && gx < cols && gy < rows && (gy < 0 || grid[gy][gx] === 0);
      });

    // A shuffled bag of all seven, as the modern games deal them.
    const next = () => {
      if (bag.length === 0) bag = [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5);
      return bag.pop()!;
    };

    /** Scores a finished board (El-Tetris). */
    const evaluate = (g: number[][], landing: number, lines: number) => {
      let rowT = 0;
      let colT = 0;
      let holes = 0;
      let wells = 0;
      for (let y = 0; y < rows; y++) {
        let prev = 1;
        for (let x = 0; x < cols; x++) {
          const f = g[y][x] ? 1 : 0;
          if (f !== prev) rowT++;
          prev = f;
        }
        if (prev === 0) rowT++;
      }
      for (let x = 0; x < cols; x++) {
        let prev = 0;
        let seen = false;
        for (let y = 0; y < rows; y++) {
          const f = g[y][x] ? 1 : 0;
          if (f !== prev) colT++;
          prev = f;
          if (f) seen = true;
          else if (seen) holes++;
        }
        if (prev === 0) colT++;
        // Wells: empty cells with filled neighbours on both sides.
        let depth = 0;
        for (let y = 0; y < rows; y++) {
          const left = x === 0 || g[y][x - 1];
          const right = x === cols - 1 || g[y][x + 1];
          if (!g[y][x] && left && right) {
            depth++;
            wells += depth;
          } else depth = 0;
        }
      }
      return W.height * landing + W.rows * lines + W.rowT * rowT + W.colT * colT + W.holes * holes + W.wells * wells;
    };

    /** Every reachable resting place for a piece, best first. */
    const options = (p: Piece) => {
      const found: { rot: number; x: number; score: number }[] = [];
      for (let rot = 0; rot < (p.kind === 1 ? 1 : 4); rot++) {
        for (let x = -2; x < cols; x++) {
          if (!fits(p.kind, rot, x, p.y)) continue;
          // The path along the top must be clear as well.
          let clear = true;
          for (let sx = Math.min(x, p.x); sx <= Math.max(x, p.x) && clear; sx++) clear = fits(p.kind, rot, sx, p.y);
          if (!clear) continue;
          let y = p.y;
          while (fits(p.kind, rot, x, y + 1)) y++;
          const g = grid.map((r) => r.slice());
          for (const [cx, cy] of ROTATIONS[p.kind][rot]) if (y + cy >= 0) g[y + cy][x + cx] = 1;
          const full = g.filter((r) => r.every(Boolean)).length;
          const kept = g.filter((r) => !r.every(Boolean));
          while (kept.length < rows) kept.unshift(new Array(cols).fill(0));
          const landing = rows - (y + 2);
          found.push({ rot, x, score: evaluate(kept, landing, full) });
        }
      }
      return found.sort((a, b) => b.score - a.score);
    };

    const choose = (p: Piece) => {
      const list = options(p);
      if (list.length === 0) return null;
      // Mostly the best idea; sometimes the second or third.
      const roll = Math.random();
      const pick = roll < 0.08 && list.length > 2 ? 2 : roll < 0.2 && list.length > 1 ? 1 : 0;
      return list[pick];
    };

    const spawn = (now: number) => {
      const kind = next();
      const p: Piece = { kind, rot: 0, x: Math.floor((cols - BOX[kind]) / 2), y: kind === 0 ? -1 : 0 };
      if (!fits(p.kind, p.rot, p.x, p.y)) {
        piece = null;
        phase = "over";
        phaseAt = now;
        return;
      }
      piece = p;
      target = null;
      phase = "think";
      phaseAt = now;
      fallAt = now;
    };

    const lock = (now: number) => {
      if (!piece) return;
      for (const [cx, cy] of cellsOf(piece)) {
        const y = piece.y + cy;
        if (y >= 0) grid[y][piece.x + cx] = piece.kind + 1;
      }
      piece = null;
      clearing = [];
      for (let y = 0; y < rows; y++) if (grid[y].every((v) => v !== 0)) clearing.push(y);
      if (clearing.length) {
        phase = "clear";
        phaseAt = now;
      } else spawn(now);
    };

    const settle = (now: number) => {
      grid = grid.filter((_, y) => !clearing.includes(y));
      while (grid.length < rows) grid.unshift(new Array(cols).fill(0));
      cleared += clearing.length * cols;
      // One level per hundred cells, the classic pace on a ten-wide board.
      level = Math.floor(cleared / 100);
      clearing = [];
      spawn(now);
    };

    // A few ragged rows to start from, like the B-type game, so the hero
    // never opens on an empty board.
    const seed = () => {
      grid = Array.from({ length: rows }, () => new Array(cols).fill(0));
      const height = Math.max(3, Math.round(rows * 0.22));
      for (let i = 0; i < height; i++) {
        const y = rows - 1 - i;
        const fill = 0.82 - i * 0.07;
        for (let x = 0; x < cols; x++) if (Math.random() < fill) grid[y][x] = 3 + rand(3);
        // At least one gap per row, so nothing clears by itself.
        grid[y][rand(cols)] = 0;
      }
    };

    const start = (now: number) => {
      seed();
      cleared = 0;
      level = 0;
      bag = [];
      spawn(now);
    };

    // ---------------------------------------------------------------- drawing
    const square = (x: number, y: number, colour: string, edge = true) => {
      const px = x * cell;
      const py = y * cell;
      ctx.fillStyle = colour;
      ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
      if (!edge) return;
      const b = Math.max(2, Math.round(cell / 9));
      ctx.fillStyle = day ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.28)";
      ctx.fillRect(px + 1, py + 1, cell - 2, b);
      ctx.fillRect(px + 1, py + 1, b, cell - 2);
      ctx.fillStyle = day ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.38)";
      ctx.fillRect(px + 1, py + cell - 1 - b, cell - 2, b);
      ctx.fillRect(px + cell - 1 - b, py + 1, b, cell - 2);
    };

    const draw = () => {
      const colours = day ? PALETTE.day : PALETTE.night;
      ctx.clearRect(0, 0, cols * cell, rows * cell);
      for (let y = 0; y < rows; y++) {
        const lit = clearing.includes(y);
        for (let x = 0; x < cols; x++) {
          const v = grid[y][x];
          if (!v) continue;
          square(x, y, lit ? (day ? "#ffffff" : "#fafafa") : colours[v - 1], !lit);
        }
      }
      if (piece) for (const [cx, cy] of cellsOf(piece)) if (piece.y + cy >= 0) square(piece.x + cx, piece.y + cy, colours[piece.kind]);
      dirty = false;
    };

    // ------------------------------------------------------------------- play
    const step = (now: number) => {
      const g = gravityMs(level);
      if (phase === "over") {
        // A quiet pause on the full board, then a fresh game at the start speed.
        if (now - phaseAt > 1800) {
          start(now);
          dirty = true;
        }
        return;
      }
      if (phase === "clear") {
        if (now - phaseAt > 320) {
          settle(now);
          dirty = true;
        }
        return;
      }
      if (!piece) return;

      // Gravity never stops, whatever the player is doing.
      const fallEvery = phase === "drop" ? Math.min(g, 38) : g;
      if (now - fallAt >= fallEvery) {
        fallAt = now;
        if (fits(piece.kind, piece.rot, piece.x, piece.y + 1)) {
          piece.y++;
          dirty = true;
          if (phase === "lock") phase = "drop";
        } else if (phase !== "lock") {
          phase = "lock";
          phaseAt = now;
        }
      }
      if (phase === "lock") {
        if (now - phaseAt > 140) {
          lock(now);
          dirty = true;
        }
        return;
      }

      if (phase === "think") {
        // A look at the board before moving. Quicker as the game speeds up.
        if (now - phaseAt < Math.max(140, 420 - level * 40) + rand(160)) return;
        target = choose(piece);
        phase = target ? "move" : "drop";
        moveAt = now;
        return;
      }

      if (phase === "move" && target) {
        const every = Math.max(55, 105 - level * 6);
        if (now - moveAt < every) return;
        moveAt = now;
        if (piece.rot !== target.rot) {
          // One quarter turn per step, with a small kick off a wall.
          const rot = (piece.rot + 1) % 4;
          for (const kick of [0, -1, 1, -2, 2]) {
            if (fits(piece.kind, rot, piece.x + kick, piece.y)) {
              piece.rot = rot;
              piece.x += kick;
              dirty = true;
              break;
            }
          }
          return;
        }
        if (piece.x !== target.x) {
          const dx = Math.sign(target.x - piece.x);
          if (fits(piece.kind, piece.rot, piece.x + dx, piece.y)) {
            piece.x += dx;
            dirty = true;
          } else phase = "drop"; // Blocked: play it where it is.
          return;
        }
        phase = "drop";
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (!onScreen || document.hidden || pausedRef.current) return;
      step(now);
      if (dirty) draw();
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (!raf && !reduced) raf = requestAnimationFrame(frame);
    };

    const setup = () => {
      const box = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cell = box.width < 640 ? 22 : 28;
      cols = Math.max(8, Math.floor(box.width / cell));
      rows = Math.max(10, Math.floor(box.height / cell));
      el.width = Math.round(box.width * dpr);
      el.height = Math.round(box.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Centre the board in the footprint.
      ctx.translate(Math.floor((box.width - cols * cell) / 2), box.height - rows * cell);
      const now = performance.now();
      start(now);
      if (reduced) {
        // A still board: the same game, fast-forwarded and frozen mid-piece.
        for (let i = 0; i < 60 && piece; i++) {
          const t = choose(piece);
          if (!t) break;
          piece.rot = t.rot;
          piece.x = t.x;
          while (fits(piece.kind, piece.rot, piece.x, piece.y + 1)) piece.y++;
          lock(now);
          if (phase === "clear") settle(now);
          if (Math.max(...grid.map((r, y) => (r.some(Boolean) ? rows - y : 0))) > rows * 0.55) break;
        }
        if (piece) piece.y = Math.min(piece.y + 2, rows - 4);
      }
      draw();
    };

    setup();
    run();

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen) run();
    });
    io.observe(el);
    const onVis = () => {
      if (!document.hidden) run();
    };
    document.addEventListener("visibilitychange", onVis);
    const offMode = onModeChange((m) => {
      day = m === "day";
      draw();
    });
    const onToggle = () => {
      if (!pausedRef.current) run();
    };
    el.addEventListener("recodd:motion", onToggle);

    let resizeTimer = 0;
    let lastWidth = el.getBoundingClientRect().width;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        // Phone browsers fire resize when the address bar hides; only a
        // real change of width restarts the board.
        const width = el.getBoundingClientRect().width;
        if (width === lastWidth) return;
        lastWidth = width;
        setup();
      }, 200);
    };
    window.addEventListener("resize", onResize);

    if (process.env.NODE_ENV !== "production") {
      // Fills the board to the top so the next piece cannot spawn (game over).
      (window as unknown as Record<string, unknown>).__heroTetrisFill = () => {
        for (let y = 1; y < rows; y++) for (let x = 0; x < cols; x++) grid[y][x] = x === 0 ? 0 : 3;
      };
      (window as unknown as Record<string, unknown>).__heroTetris = () => ({ cols, rows, level, cleared, phase, piece: piece && { ...piece }, target, gravity: gravityMs(level), filled: grid.flat().filter(Boolean).length });
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      el.removeEventListener("recodd:motion", onToggle);
      offMode();
      window.removeEventListener("resize", onResize);
    };
  }, [reduced]);

  const toggle = () => {
    const next = !paused;
    setPaused(next);
    pausedRef.current = next;
    try {
      localStorage.setItem("recodd:hero-motion", next ? "paused" : "playing");
    } catch {
      /* remembered for this page only */
    }
    canvas.current?.dispatchEvent(new Event("recodd:motion"));
  };

  return (
    <>
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
      {!reduced && (
        <button
          type="button"
          onClick={toggle}
          aria-pressed={paused}
          className="t-label absolute bottom-3 right-3 z-30 flex items-center gap-2 press border-[2px] border-paper bg-void/90 px-2.5 py-2 text-paper hover:border-voltage-yellow hover:text-voltage-yellow md:bottom-5 md:right-5"
        >
          <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
          {paused ? "PLAY BACKGROUND" : "PAUSE BACKGROUND"}
        </button>
      )}
    </>
  );
}
