"use client";

import { useEffect, useRef, useState } from "react";
import { onModeChange } from "@/lib/mode";
import { play } from "@/lib/sfx";
import { DAY, NIGHT, lanterns, layoutFor, paintScene, rng, type Layout } from "./gardenPaint";
import {
  drawCentred,
  drawFighter,
  drawText,
  loadProgress,
  resetProgress,
  saveProgress,
  type Arena,
  type Input,
  type Progress,
  type Stage,
  type StageOptions,
  type UiButton,
} from "./game/core";

/**
 * The Quote page's backdrop: a pixel garden with one big cherry tree,
 * drawn on a small canvas and scaled up with hard edges. The scene is
 * painted once (gardenPaint.ts) and each tick only adds clouds or stars,
 * falling petals, a butterfly or fireflies. It ticks 12 times a second on
 * purpose: stepped movement reads as a game, not a video. It stops while
 * the tab is hidden, and is a still frame under reduced motion.
 *
 * On a laptop the garden is also REC ODD: AFTER HOURS. It starts as Snake,
 * played left of the menu column, and every level stays inside that same
 * rectangle, with its controls on the name plate in the corner. Nothing
 * here moves, covers or resizes the quote form. Keys are only taken while
 * the game is running and focused: a click anywhere else, or focus on any
 * field, pauses it and hands the keyboard straight back to the page.
 * Levels 2 and 3 are separate files, downloaded when they are reached.
 */

type Petal = { x: number; y: number; vx: number; vy: number; phase: number; kind: number; tone: number; ripe: boolean };
type Fly = { x: number; y: number; phase: number; speed: number };

// Snake. One cell is CELL canvas pixels; the field is measured in cells.
const CELL = 6;
const GOAL = 30;
const SNAKE = { body: "#ffffff", line: "#000000", eye: "#e0162b" };
type Cell = { x: number; y: number };
// wallX, wallY: the corner cell of the name plate, which stands in the field.
type Field = { x: number; y: number; cols: number; rows: number; wallX: number; wallY: number };

type Status = "idle" | "menu" | "snake" | "over" | "transform" | "loading" | "stage" | "victory";
type Hud = { line: string; buttons: UiButton[]; hidden: boolean };

const MOVES: Record<string, Cell> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
};
const HELD: Record<string, keyof Input> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

function isField(el: EventTarget | null) {
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

export default function GardenScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const press = useRef<(id: string) => void>(() => {});
  const [hud, setHud] = useState<Hud>({ line: "Arrow keys or WASD", buttons: [{ id: "play", label: "Play snake", wide: true }], hidden: false });
  const [badge, setBadge] = useState("");

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = document.createElement("canvas");
    let night = document.documentElement.dataset.mode === "night";
    let wideNow = false;
    let L: Layout;
    let petals: Petal[] = [];
    let flies: Fly[] = [];
    let clouds: { x: number; y: number; w: number; speed: number }[] = [];
    let sizeKey = "";
    let frame = 0;
    let raf = 0;
    let last = 0;

    // ---------------------------------------------------------- game state
    const keyboard = window.matchMedia("(pointer: fine)").matches;
    let field: Field | null = null;
    let status: Status = "idle";
    let paused = false;
    /** True while the game holds the keyboard. */
    let focused = false;
    let progress: Progress = loadProgress();
    let level: 1 | 2 | 3 = 1;
    let stage: Stage | null = null;
    let stageAt = 0;
    let transformAt = 0;
    let victoryAt = 0;
    let from: { x: number; y: number }[] = [];
    let snake: Cell[] = [];
    let dir: Cell = { x: 1, y: 0 };
    let turns: Cell[] = [];
    let grow = 0;
    let score = 0;
    let best = 0;
    let lastStep = 0;
    let hudAt = 0;
    const input: Input = { left: false, right: false, up: false, down: false, action: false, jump: false };

    const arena = (): Arena | null =>
      field && { x: field.x, y: field.y, w: field.cols * CELL, h: Math.min(field.rows, field.wallY) * CELL };

    // ------------------------------------------------------------- the plate
    const btn = (id: string, label: string, wide = false, disabled = false): UiButton => ({ id, label, wide, disabled });
    const show = () => {
      let line = "";
      let buttons: UiButton[] = [];
      const canExit = btn("exit", "Exit");
      if (status === "idle") {
        line = progress.unlocked > 1 ? `Saved: level ${progress.unlocked} unlocked` : "Arrow keys or WASD";
        buttons = progress.unlocked > 1 ? [btn("play", "Play snake", true), btn("menu", "Levels")] : [btn("play", "Play snake", true)];
      } else if (status === "menu") {
        line = "Replay a level, or reset";
        buttons = [btn("l1", "1"), btn("l2", "2", false, progress.unlocked < 2), btn("l3", "3", false, progress.unlocked < 3), btn("reset", "Reset"), btn("back", "Back")];
      } else if (paused) {
        line = `Paused · level ${level}`;
        buttons = [btn("resume", "Resume", true), canExit];
      } else if (status === "snake") {
        line = `Petals ${score} / ${GOAL} · ${GOAL} unlocks level 2`;
        buttons = [btn("pause", "Pause", true), canExit];
      } else if (status === "over") {
        line = `Game over · ${score} / ${GOAL} · Best ${best}`;
        buttons = [btn("play", "Play again", true), canExit];
      } else if (status === "transform") {
        const done = still || performance.now() - transformAt > 1500;
        line = done ? "Level 2: this was never just Snake." : "Something is happening…";
        buttons = [btn("start2", "Start level 2", true, !done), canExit];
      } else if (status === "loading") {
        line = "Loading…";
        buttons = [btn("wait", "Loading", true, true), canExit];
      } else if (status === "stage" && stage) {
        const s = stage.ui();
        line = s.line;
        buttons = [...s.buttons, btn("pause", "Pause")];
      } else if (status === "victory") {
        line = "You found the odd.";
        buttons = [btn("badge", "Badge"), btn("again", "Again"), btn("quote", "Quote")];
      }
      // While a level is actually being played the plate steps aside; the
      // score sits at the top of the game area instead. It comes back for
      // anything that needs a button: pause, game over, menus, intros.
      const hidden =
        !paused && (status === "snake" || (status === "stage" && buttons.some((b) => b.id === "attack" || b.id === "shield")));
      setHud({ line, buttons, hidden });
    };

    // ------------------------------------------------------------ painting
    const paint = () => {
      const sctx = scene.getContext("2d");
      if (sctx && L) paintScene(sctx, L, wideNow, night ? NIGHT : DAY, night);
    };

    const rest = () => {
      if (!field) return;
      const y = Math.min(Math.round(field.rows * 0.7), field.wallY - 2);
      const x = Math.round(field.cols * 0.3);
      snake = [0, 1, 2, 3].map((i) => ({ x: x - i, y }));
      dir = { x: 1, y: 0 };
      turns = [];
      grow = 0;
    };

    // Everything left of the menu column and under the top bar. The name
    // plate sits in the bottom corner of it, and is a wall.
    const measure = (W: number, scale: number, wide: boolean) => {
      field = null;
      if (!wide || !keyboard) return;
      const bar = document.querySelector(".garden header")?.getBoundingClientRect().bottom ?? 0;
      const box = plate.current?.getBoundingClientRect();
      const top = Math.ceil(bar / scale) + 3;
      const cols = Math.floor((W * 0.42 - 8) / CELL);
      const rows = Math.floor((Math.floor(window.innerHeight / scale) - 3 - top) / CELL);
      if (cols < 10 || rows < 10) return;
      field = {
        x: 3,
        y: top,
        cols,
        rows,
        wallX: box ? Math.ceil((box.right / scale + 2 - 3) / CELL) : 0,
        wallY: box ? Math.floor((box.top / scale - 2 - top) / CELL) : rows,
      };
    };

    const build = () => {
      const box = canvas.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return;
      wideNow = box.width >= 1024;
      const scale = box.width >= 1900 ? 5 : box.width >= 640 ? 4 : 3;
      const W = Math.ceil(box.width / scale);
      const H = Math.ceil(box.height / scale);
      const key = `${W}x${H}`;
      if (key === sizeKey) return;
      sizeKey = key;

      canvas.width = scene.width = W;
      canvas.height = scene.height = H;
      L = layoutFor(W, H, wideNow);
      paint();

      measure(W, scale, wideNow);
      if (status === "snake" || status === "over") {
        // A new canvas size is a new Snake field.
        status = "idle";
        score = 0;
      }
      if (!field && status !== "idle" && status !== "menu") {
        // No room left for the game (the window got small): stop it, keep progress.
        stage = null;
        status = "idle";
      }
      const a = arena();
      if (stage && a) {
        stage.resize(a);
        pause();
      }
      rest();
      show();

      const r = rng(7);
      const count = Math.round(Math.min(70, Math.max(18, (W * H) / 1300)));
      petals = Array.from({ length: count }, (_, i) => ({
        x: L.canopyX + (r() - 0.5) * L.R * 3.4,
        y: r() * H,
        vx: 0.25 + r() * 0.5,
        vy: 0.45 + r() * 0.7,
        phase: r() * 6.28,
        kind: i % 3,
        tone: i % 4,
        ripe: i % 5 === 0,
      }));
      flies = Array.from({ length: Math.round(Math.min(16, Math.max(6, W / 30))) }, () => ({
        x: r() * W,
        y: L.horizon - 6 + r() * (H - L.horizon),
        phase: r() * 6.28,
        speed: 0.6 + r() * 0.8,
      }));
      clouds = [0.12, 0.47, 0.8].map((at, i) => ({
        x: W * at,
        y: Math.round(L.horizon * (0.12 + i * 0.17)),
        w: Math.round(W * (0.1 + (i % 2) * 0.05)),
        speed: 0.05 + i * 0.025,
      }));
      draw();
    };

    // ------------------------------------------------------------- drawing
    const drawSnake = () => {
      if (!field) return;
      const fx = field.x;
      const fy = field.y;
      ctx.fillStyle = SNAKE.line;
      for (const s of snake) ctx.fillRect(fx + s.x * CELL - 1, fy + s.y * CELL - 1, CELL + 2, CELL + 2);
      ctx.fillStyle = SNAKE.body;
      for (const s of snake) ctx.fillRect(fx + s.x * CELL, fy + s.y * CELL, CELL, CELL);
      const hx = fx + snake[0].x * CELL;
      const hy = fy + snake[0].y * CELL;
      ctx.fillStyle = SNAKE.eye;
      if (dir.x !== 0) {
        const ex = hx + (dir.x > 0 ? 3 : 1);
        ctx.fillRect(ex, hy + 1, 2, 1);
        ctx.fillRect(ex, hy + 4, 2, 1);
      } else {
        const ey = hy + (dir.y > 0 ? 3 : 1);
        ctx.fillRect(hx + 1, ey, 1, 2);
        ctx.fillRect(hx + 4, ey, 1, 2);
      }
    };

    /** The snake coils into the fighter: body into limbs, head into helmet, tail into scarf. */
    const drawTransform = (now: number) => {
      const a = arena();
      if (!a) return;
      const k = still ? 1 : Math.min(1, (now - transformAt) / 1300);
      const ease = 1 - (1 - k) * (1 - k);
      const feetX = a.x + Math.round(a.w / 2);
      const feetY = a.y + Math.round(a.h * 0.62);
      const spots = [
        [0, -15], [-1, -8], [1, -8], [3, -8], [-2, -3], [2, -3], [0, -10], [-1, -5], [2, -6],
      ];
      ctx.fillStyle = "rgba(58,34,56,0.35)";
      ctx.fillRect(a.x, a.y, a.w, a.h);
      if (k < 1) {
        from.forEach((p, i) => {
          const last = i >= from.length - 2;
          const [tx, ty] = i === 0 ? spots[0] : last ? [-6 - (from.length - 1 - i) * 2, -12] : spots[1 + ((i - 1) % (spots.length - 1))];
          const x = p.x + (feetX + tx - p.x) * ease;
          const y = p.y + (feetY + ty - p.y) * ease;
          ctx.fillStyle = "#000000";
          ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5);
          ctx.fillStyle = last ? "#e0162b" : "#ffffff";
          ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        });
      } else {
        drawFighter(ctx, feetX, feetY, 1, "win", now);
        const big = a.w > 110 ? 2 : 1;
        drawCentred(ctx, "LEVEL 2:", a.x + a.w / 2, feetY + 8, a.w - 8, "#ffe36e", big, "#3a2238");
        drawCentred(ctx, "THIS WAS NEVER JUST SNAKE.", a.x + a.w / 2, feetY + 8 + 8 * big, a.w - 8, "#ffffff", 1, "#3a2238");
      }
    };

    const drawVictory = (now: number) => {
      const a = arena();
      if (!a) return;
      const t = now - victoryAt;
      // The garden is back. A burst of petals, and the words.
      if (t < 2500 && !still) {
        const r = rng(Math.floor(t / 80));
        for (let i = 0; i < 26; i++) {
          ctx.fillStyle = ["#ffffff", "#ffd9e8", "#ffb3cf", "#f58fb6"][i % 4];
          ctx.fillRect(Math.round(a.x + r() * a.w), Math.round(a.y + ((r() * a.h + t * 0.03 * (1 + (i % 3))) % a.h)), 2, 1);
        }
      }
      const big = a.w > 110 ? 2 : 1;
      const top = a.y + Math.round(a.h * 0.24);
      const y = top + 6;
      // Measured first (drawn off the arena), so the card fits the words.
      const h1 = drawCentred(ctx, "YOU FOUND THE ODD.", -999, -999, a.w - 14, "#000", big);
      const h2 = drawCentred(ctx, "THE GARDEN IS RESTORED.", -999, -999, a.w - 14, "#000");
      const h3 = drawCentred(ctx, "NO PRIZES. JUST BRAGGING RIGHTS.", -999, -999, a.w - 14, "#000");
      ctx.fillStyle = "rgba(58,34,56,0.78)";
      ctx.fillRect(a.x + 4, top, a.w - 8, h1 + h2 + h3 + 14);
      drawCentred(ctx, "YOU FOUND THE ODD.", a.x + a.w / 2, y, a.w - 14, "#ffe36e", big);
      drawCentred(ctx, "THE GARDEN IS RESTORED.", a.x + a.w / 2, y + h1 + 2, a.w - 14, "#fff7e6");
      drawCentred(ctx, "NO PRIZES. JUST BRAGGING RIGHTS.", a.x + a.w / 2, y + h1 + h2 + 3, a.w - 14, "#ffd3e3");
    };

    const draw = () => {
      if (!L) return;
      const { W, H } = L;
      const now = performance.now();
      ctx.drawImage(scene, 0, 0);

      if (night) {
        // A few stars breathe in and out, slowly. Never a flash.
        const r = rng(3);
        for (let i = 0; i < 14; i++) {
          const x = Math.floor(r() * W);
          const y = Math.floor(r() * (L.horizon - 14));
          if (Math.sin(frame * 0.06 + i * 1.7) > 0.4) {
            ctx.fillStyle = "#fff6c8";
            ctx.fillRect(x, y, 1, 1);
          }
        }
        // Lantern glow, a soft flicker.
        for (const l of lanterns(L, wideNow)) {
          const a = 0.16 + Math.sin(frame * 0.09 + l.x) * 0.03;
          ctx.fillStyle = `rgba(255,214,110,${a})`;
          ctx.fillRect(l.x - 4, l.y - 9, 9, 8);
          ctx.fillStyle = `rgba(255,214,110,${a * 0.6})`;
          ctx.fillRect(l.x - 7, l.y - 12, 15, 14);
        }
      } else {
        for (const c of clouds) {
          const x = Math.round(c.x);
          ctx.fillStyle = DAY.cloudShade;
          ctx.fillRect(x + 1, c.y + 3, c.w - 2, 2);
          ctx.fillStyle = DAY.cloud;
          ctx.fillRect(x, c.y + 1, c.w, 3);
          ctx.fillRect(x + Math.round(c.w * 0.18), c.y - 1, Math.round(c.w * 0.34), 3);
          ctx.fillRect(x + Math.round(c.w * 0.46), c.y - 3, Math.round(c.w * 0.3), 5);
        }
      }

      const P = night ? NIGHT : DAY;
      const snakeOn = field && (status === "snake" || status === "over" || (paused && level === 1));
      if (field && snakeOn) {
        // The edge of the field, dotted, only while a game is on.
        ctx.strokeStyle = night ? "rgb(255 246 200 / 0.6)" : "rgb(255 255 255 / 0.8)";
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.strokeRect(field.x - 1.5, field.y - 1.5, field.cols * CELL + 3, field.rows * CELL + 3);
        ctx.setLineDash([]);
      }

      for (const p of petals) {
        const x = Math.round(p.x);
        const y = Math.round(p.y);
        if (snakeOn && p.ripe) {
          // An apple: a petal big enough to chase.
          ctx.fillStyle = P.blossomEdge;
          ctx.fillRect(x - 2, y - 1, 5, 3);
          ctx.fillRect(x - 1, y - 2, 3, 5);
          ctx.fillStyle = P.petal[2];
          ctx.fillRect(x - 1, y - 1, 3, 3);
          ctx.fillStyle = P.petal[0];
          ctx.fillRect(x - 1, y - 1, 2, 1);
          continue;
        }
        ctx.fillStyle = P.petal[p.tone];
        ctx.fillRect(x, y, 1, 1);
        if (p.kind > 0) ctx.fillRect(x + 1, y + (p.kind === 2 ? 1 : 0), 1, 1);
      }

      if (night) {
        // Fireflies drift low over the lawn, each glowing on its own slow beat.
        for (const f of flies) {
          const glow = Math.sin(f.phase);
          if (glow < -0.2) continue;
          ctx.fillStyle = glow > 0.5 ? "#f1ff9a" : "#b8c95e";
          ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
        }
      } else {
        // One butterfly over the lawn, two frames of wing.
        const bx = Math.round(W * 0.34 + Math.sin(frame * 0.05) * W * 0.07);
        const by = Math.round(L.horizon + (H - L.horizon) * 0.3 + Math.sin(frame * 0.13) * 5);
        ctx.fillStyle = "#ffffff";
        if (frame % 4 < 2) {
          ctx.fillRect(bx - 2, by - 1, 2, 2);
          ctx.fillRect(bx + 1, by - 1, 2, 2);
        } else {
          ctx.fillRect(bx - 1, by - 2, 1, 3);
          ctx.fillRect(bx + 1, by - 2, 1, 3);
        }
        ctx.fillStyle = "#3a2238";
        ctx.fillRect(bx, by - 1, 1, 2);
      }

      // The game, always inside the field.
      if (field && (status === "idle" || status === "menu" || snakeOn)) drawSnake();
      if (status === "transform" || (status === "loading" && level === 2)) drawTransform(now);
      if ((status === "stage" || (status === "loading" && level === 3)) && stage) stage.draw(ctx);
      if (status === "loading" && level === 3 && !stage) {
        const a = arena();
        if (a) {
          ctx.fillStyle = "#16131f";
          ctx.fillRect(a.x, a.y, a.w, a.h);
          drawCentred(ctx, "LOADING...", a.x + a.w / 2, a.y + a.h / 2, a.w, "#ffe36e");
        }
      }
      if (status === "victory") drawVictory(now);
      if (field && !paused && (status === "snake" || status === "stage")) {
        const a = arena()!;
        if (status === "snake") {
          // The score, at the top of the field.
          const label = `PETALS ${score} / ${GOAL}`;
          drawText(ctx, label, a.x + Math.round(a.w / 2 - (label.length * 4 * 2) / 2), field.y + 3, "#fff7e6", 2, "#3a2238");
          drawCentred(ctx, `${GOAL} UNLOCKS LEVEL 2`, a.x + a.w / 2, field.y + 16, a.w, "#ffd3e3", 1, "#3a2238");
        }
        // How to stop, under the play area where the plate usually is.
        const hint = status === "stage" && level === 2 ? "SPACE OR CLICK: ATTACK · ESC: PAUSE" : status === "stage" ? "SPACE OR CLICK: SHIELD · ESC: PAUSE" : "ESC: PAUSE";
        drawCentred(ctx, hint, a.x + a.w / 2, field.y + field.rows * CELL - 8, a.w - 4, "#fff7e6", 1, "#3a2238");
      }
      if (paused && field) {
        const a = arena()!;
        drawText(ctx, "PAUSED", a.x + Math.round(a.w / 2) - 11, a.y + 26, "#ffe36e", 1, "#3a2238");
      }
    };

    // Start a petal again from somewhere in the blossom.
    const shed = (p: Petal) => {
      p.x = L.canopyX + (Math.random() - 0.5) * L.R * 2.2;
      p.y = L.canopyY + (Math.random() - 0.6) * L.R * 1.2;
    };

    // ---------------------------------------------------------------- snake
    const snakeStep = () => {
      if (!field) return;
      dir = turns.shift() ?? dir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      // The tail cell is free this step unless the snake is growing.
      const body = grow > 0 ? snake : snake.slice(0, -1);
      const wall = head.x < 0 || head.y < 0 || head.x >= field.cols || head.y >= field.rows;
      if (wall || body.some((s) => s.x === head.x && s.y === head.y)) {
        status = "over";
        best = Math.max(best, score);
        play("hurt");
        show();
        return;
      }
      snake.unshift(head);
      if (grow > 0) grow--;
      else snake.pop();
    };

    // Any ripe petal touching the head is eaten, whoever moved into whom.
    const eat = () => {
      if (!field) return;
      const hx = field.x + snake[0].x * CELL;
      const hy = field.y + snake[0].y * CELL;
      for (const p of petals) {
        if (!p.ripe || p.x < hx - 2 || p.x > hx + CELL + 1 || p.y < hy - 2 || p.y > hy + CELL + 1) continue;
        shed(p);
        grow++;
        score++;
        play("eat");
        if (score >= GOAL) {
          // Exactly thirty: stop safely and begin the change.
          transform();
          return;
        }
        show();
      }
    };

    // ---------------------------------------------------------- the levels
    const transform = () => {
      if (!field) return;
      status = "transform";
      transformAt = performance.now();
      from = snake.map((s) => ({ x: field!.x + s.x * CELL + CELL / 2, y: field!.y + s.y * CELL + CELL / 2 }));
      progress = { ...progress, unlocked: Math.max(progress.unlocked, 2) as 2 | 3, fight: progress.unlocked >= 2 ? progress.fight : 0 };
      saveProgress(progress);
      play("level");
      show();
      // The next level downloads while the snake changes shape.
      void import("./game/fighter");
      window.setTimeout(show, still ? 0 : 1520);
    };

    const opts = (lv: 2 | 3): StageOptions => ({
      arena: arena()!,
      reduced: still,
      night,
      checkpoint: lv === 2 ? progress.fight : progress.boss ? 1 : 0,
      save: (cp) => {
        progress = lv === 2 ? { ...progress, fight: cp } : { ...progress, boss: cp === 1 };
        saveProgress(progress);
      },
      complete: () => (lv === 2 ? enter(3) : win()),
    });

    const enter = async (lv: 1 | 2 | 3) => {
      if (!field) return;
      level = lv;
      paused = false;
      stage = null;
      if (lv === 1) {
        score = 0;
        rest();
        status = "snake";
        lastStep = performance.now();
        show();
        run();
        return;
      }
      if (lv === 3) {
        progress = { ...progress, unlocked: 3 };
        saveProgress(progress);
      }
      status = "loading";
      show();
      run();
      try {
        const mod = lv === 2 ? await import("./game/fighter") : await import("./game/shooter");
        if (level !== lv || status !== "loading" || !field) return;
        stage = lv === 2 ? (mod as typeof import("./game/fighter")).createFighter(opts(2)) : (mod as typeof import("./game/shooter")).createShooter(opts(3));
        status = "stage";
        stageAt = performance.now();
        if (lv === 3) play("level");
      } catch {
        status = "idle";
      }
      show();
      run();
    };

    const win = () => {
      progress = { ...progress, won: true, boss: false };
      saveProgress(progress);
      stage = null;
      status = "victory";
      victoryAt = performance.now();
      focused = false;
      clearInput();
      play("success");
      show();
      run();
    };

    const makeBadge = () => {
      // A 48 x 48 pixel badge, drawn here and saved as a PNG. No details asked.
      const c = document.createElement("canvas");
      c.width = c.height = 48;
      const b = c.getContext("2d");
      if (!b) return;
      b.fillStyle = "#3a2238";
      b.fillRect(0, 0, 48, 48);
      b.fillStyle = "#ffd3e3";
      b.fillRect(2, 2, 44, 44);
      b.fillStyle = "#fff7e6";
      b.fillRect(4, 4, 40, 40);
      b.fillStyle = "#d6337a";
      for (let i = 0; i < 6; i++) b.fillRect(6 + i * 7, 13 + ((i * 5) % 7), 2, 2);
      drawFighter(b, 24, 31, 1, "win", 0);
      drawText(b, "FOUND", 14, 34, "#3a2238");
      drawText(b, "THE ODD", 10, 40, "#d6337a");
      drawText(b, "REC", 4, 5, "#3a2238");
      const big = document.createElement("canvas");
      big.width = big.height = 480;
      const g = big.getContext("2d");
      if (!g) return;
      g.imageSmoothingEnabled = false;
      g.drawImage(c, 0, 0, 480, 480);
      big.toBlob((blob) => {
        if (!blob) return;
        setBadge((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(blob);
        });
      });
    };

    // ----------------------------------------------------------- the loop
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      let moved = false;
      const dt = Math.min(50, now - (stageAt || now));
      if (now - last >= 1000 / 12) {
        last = now;
        frame++;
        moved = true;
        const { W, H } = L;
        const live = field && status === "snake" && !paused ? field : null;
        for (const p of petals) {
          p.phase += 0.16;
          p.x += p.vx + Math.sin(p.phase) * 0.7;
          p.y += p.vy;
          // During a game an apple that leaves the field is no use to anyone.
          const lost = live && p.ripe && (p.x > live.x + live.cols * CELL + 2 || p.y > live.y + live.rows * CELL + 2);
          if (lost || p.y > H + 2 || p.x > W + 4) shed(p);
        }
        for (const c of clouds) {
          c.x += c.speed;
          if (c.x > W + 4) c.x = -c.w - 4;
        }
        for (const f of flies) {
          f.phase += 0.05 * f.speed;
          f.x += Math.sin(f.phase * 0.7) * 0.4;
          f.y += Math.cos(f.phase * 0.5) * 0.25;
          if (f.x < 0) f.x = W;
          if (f.x > W) f.x = 0;
        }
      }
      // Snake keeps its own time, and quickens as it grows.
      if (status === "snake" && !paused && now - lastStep >= Math.max(80, 150 - score * 3)) {
        lastStep = now;
        moved = true;
        snakeStep();
        if (status === "snake") eat();
      }
      if (status === "transform" || status === "victory" || status === "loading") moved = true;
      if (status === "stage" && stage) {
        if (!paused) stage.update(dt, input);
        stageAt = now;
        moved = true;
        if (now - hudAt > 200) {
          hudAt = now;
          show();
        }
      }
      if (!moved) return;
      draw();
    };

    // With reduced motion the garden stays still until a game is asked for.
    const run = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      const gameOn = status !== "idle" && status !== "menu" && status !== "over" && !paused;
      if ((!still || gameOn) && !document.hidden && L) {
        stageAt = performance.now();
        raf = requestAnimationFrame(tick);
      } else draw();
    };

    const clearInput = () => {
      input.left = input.right = input.up = input.down = input.action = input.jump = false;
    };

    const running = () => (status === "snake" || status === "stage") && !paused;

    function pause() {
      if (!(status === "snake" || status === "stage") || paused) return;
      paused = true;
      clearInput();
      show();
      run();
    }

    /** Hand the keyboard back to the page. */
    const release = () => {
      focused = false;
      clearInput();
      pause();
    };

    press.current = (id: string) => {
      focused = true;
      if (id === "play" || id === "l1" || id === "again") {
        if (id === "again") progress = loadProgress();
        enter(1);
      } else if (id === "pause") pause();
      else if (id === "resume") {
        paused = false;
        lastStep = performance.now();
        show();
        run();
      } else if (id === "exit") {
        paused = false;
        stage = null;
        status = "idle";
        focused = false;
        clearInput();
        rest();
        show();
        run();
      } else if (id === "menu") {
        status = "menu";
        show();
      } else if (id === "back") {
        status = "idle";
        show();
      } else if (id === "reset") {
        progress = resetProgress();
        status = "idle";
        show();
      } else if (id === "l2" || id === "start2") {
        if (id === "l2") progress = { ...progress, fight: progress.fight };
        enter(2);
      } else if (id === "l3") enter(3);
      else if (id === "badge") makeBadge();
      else if (id === "quote") {
        status = "idle";
        focused = false;
        rest();
        show();
        run();
        const target = document.querySelector<HTMLInputElement>("#quote input:not([tabindex='-1'])");
        target?.focus({ preventScroll: true });
        document.getElementById("quote")?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
      } else if (stage) stage.press(id);
      show();
    };

    // ----------------------------------------------------------- keyboard
    const onKeyDown = (e: KeyboardEvent) => {
      if (!focused || !running() || isField(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") {
        pause();
        return;
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (status === "snake") {
        const d = MOVES[key];
        if (!d) return;
        e.preventDefault();
        const from = turns[turns.length - 1] ?? dir;
        if (d.x !== -from.x && d.y !== -from.y && turns.length < 2) turns.push(d);
        return;
      }
      const held = HELD[key];
      if (held) {
        e.preventDefault();
        if (held === "up" && !input.up) input.jump = true;
        (input as Record<string, boolean>)[held] = true;
      } else if (key === " ") {
        e.preventDefault();
        if (!e.repeat) input.action = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const held = HELD[key];
      if (held) (input as Record<string, boolean>)[held] = false;
      // Space must not also click the focused plate button.
      if (key === " " && focused && running() && !isField(e.target)) e.preventDefault();
    };

    // A click outside the game, or focus anywhere outside the plate, hands
    // the keyboard back at once.
    const inGame = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (t && plate.current?.contains(t)) return true;
      if (t instanceof Element && t.closest(".g-column, header, a, button, input, select, textarea")) return false;
      const a = arena();
      const box = canvas.getBoundingClientRect();
      if (!a || !L) return false;
      const scale = box.width / L.W;
      const x = e.clientX / scale;
      const y = e.clientY / scale;
      return x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + (field ? field.rows * CELL : a.h);
    };
    const onPointer = (e: PointerEvent) => {
      if (!focused) return;
      if (!inGame(e)) return release();
      // With the plate out of the way, a click in the arena is the attack
      // (level 2) or the shield (level 3).
      if (status === "stage" && running() && !plate.current?.contains(e.target as Node)) {
        e.preventDefault();
        input.action = true;
      }
    };
    const onFocus = (e: FocusEvent) => {
      if (plate.current?.contains(e.target as Node)) return;
      if (focused || isField(e.target)) release();
    };
    const onBlur = () => release();
    const onHide = () => {
      if (document.hidden) release();
      run();
    };

    build();
    run();

    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(build, 150);
    };
    const offMode = onModeChange((m) => {
      night = m === "night";
      paint();
      draw();
    });
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("visibilitychange", onHide);

    if (process.env.NODE_ENV !== "production") {
      // Lets the local checks drive the game without playing it by hand.
      (window as unknown as Record<string, unknown>).__afterHours = {
        state: () => ({ status, paused, focused, level, score, head: snake[0], progress, field, arena: arena(), hud: stage?.ui() }),
        setScore: (n: number) => {
          score = n;
        },
        // Drops one ripe petal on the snake's head; the real eat() counts it.
        feed: () => {
          const p = petals.find((q) => q.ripe);
          if (!p || !field) return;
          // Where the head will be after its next step.
          const d = turns[0] ?? dir;
          p.x = field.x + (snake[0].x + d.x) * CELL + 2;
          p.y = field.y + (snake[0].y + d.y) * CELL + 2;
          p.vx = p.vy = 0;
        },
        stage: () => stage,
      };
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      offMode();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  // Free the badge image when leaving.
  useEffect(() => () => {
    if (badge) URL.revokeObjectURL(badge);
  }, [badge]);

  const { line, buttons } = hud;

  return (
    <>
      <canvas ref={ref} className="garden-scene" aria-hidden="true" />

      {/* The area name, as a game shows it when you arrive, and the game. */}
      <div ref={plate} className={`g-place ${hud.hidden ? "is-hidden" : ""}`}>
        <p className="g-small text-[var(--g-pink)]">Now entering</p>
        <p className="g-title mt-1 text-xl">Sakura Garden</p>
        <div className="g-game">
          <p className="g-small g-game-line mt-3 text-[var(--g-ink-soft)]" aria-live="polite" title={line}>
            {line}
          </p>
          <div className="g-game-row mt-2" role="group" aria-label="Game controls">
            {buttons.map((b) => {
              const isAction = b.id === "attack" || b.id === "shield";
              const levelBtn = /^l\d$/.test(b.id);
              if (b.id === "badge" && badge) {
                return (
                  <a key="dl" href={badge} download="recodd-found-the-odd.png" className="g-btn g-btn-small g-btn-row" data-sfx="success">
                    Save
                  </a>
                );
              }
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`g-btn g-btn-small g-btn-row ${b.wide ? "g-btn-wide" : "g-btn-quiet"}`}
                  disabled={b.disabled}
                  data-sfx={isAction ? "none" : b.id === "play" || b.id === "start2" ? "select" : undefined}
                  aria-label={levelBtn ? `Play level ${b.label}` : b.id === "badge" ? "Make a victory badge to download" : undefined}
                  onClick={() => press.current(b.id)}
                >
                  {b.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
