import { play } from "@/lib/sfx";
import { clamp, drawBar, drawCentred, drawText, overlap, type Arena, type Input, type Stage, type StageOptions, type Ui } from "./core";

/**
 * LEVEL 3 — ESCAPE FROM THE BROKEN INTERNET.
 *
 * The snake, rebuilt as a tiny ship, flies up through a collapsing pixel
 * internet. Arrow keys move, the guns fire on their own, and Space or the
 * SHIELD button raises a shield for a moment, then it has to recharge.
 * Error windows, loading wheels and rogue cursors come first, then THE
 * 404, a giant broken browser window with eyes and teeth. Every attack it
 * makes is shown before it lands. Beating it restores the garden.
 */

type Box = { x: number; y: number; w: number; h: number };
type Enemy = Box & { kind: "error" | "wheel" | "cursor"; hp: number; t: number; vx: number; vy: number; fire: number; aim?: { x: number; y: number }; tele: number; base: number };
type Bullet = Box & { vx: number; vy: number; mine: boolean };
type Phase = "intro" | "waves" | "boss" | "lost" | "won";

const SHIELD_ON = 1400;
const SHIELD_COOL = 4000;
const WAVES = 42000;

export function createShooter(o: StageOptions): Stage {
  let arena: Arena = o.arena;
  let W = arena.w;
  let H = arena.h;

  let phase: Phase = "intro";
  let phaseT = 0;
  let clock = 0;
  let checkpointBoss = o.checkpoint === 1;

  const ship = { x: 0, y: 0, hp: 100, inv: 0, fire: 0, shield: 0, cool: 0 };
  let enemies: Enemy[] = [];
  let bullets: Bullet[] = [];
  let debris: { x: number; y: number; s: number; c: string; v: number }[] = [];
  let sparks: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [];
  let spawnT = 0;
  let wavesT = 0;
  let pending = false;

  const boss = {
    x: 0, y: -40, w: 0, h: 30, hp: 160, max: 160, state: "enter" as "enter" | "move" | "tele" | "act" | "rest",
    attack: "", t: 0, wait: 0, dir: 1, jaw: 0, col: 0, hurt: 0, dead: 0,
  };

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  const resetShip = () => {
    ship.x = W / 2;
    ship.y = H - 16;
    ship.hp = 100;
    ship.inv = 0;
    ship.fire = 0;
    ship.shield = 0;
    ship.cool = 0;
    enemies = [];
    bullets = [];
    sparks = [];
    spawnT = 600;
    wavesT = 0;
    boss.w = Math.max(44, Math.round(W * 0.66));
    boss.x = (W - boss.w) / 2;
    boss.y = -boss.h - 4;
    boss.hp = boss.max;
    boss.state = "enter";
    boss.t = 0;
    boss.jaw = 0;
    boss.hurt = 0;
    boss.dead = 0;
  };
  const seedDebris = () => {
    debris = Array.from({ length: Math.round((W * H) / 450) }, () => ({
      x: rnd(0, W),
      y: rnd(0, H),
      s: Math.random() < 0.3 ? 3 : 2,
      c: ["#3a2238", "#2a2440", "#d6337a", "#ffe800", "#fff7e6"][Math.floor(rnd(0, Math.random() < 0.8 ? 2 : 5))],
      v: rnd(8, 26),
    }));
  };
  resetShip();
  seedDebris();

  const shipBox = (): Box => ({ x: ship.x - 3, y: ship.y - 3, w: 7, h: 6 });
  const burst = (x: number, y: number, c: string, n = 6) => {
    for (let i = 0; i < n; i++) sparks.push({ x, y, vx: rnd(-50, 50), vy: rnd(-50, 50), t: 380, c });
  };

  const hurt = (dmg: number) => {
    if (ship.inv > 0 || phase === "lost" || phase === "won") return;
    if (ship.shield > 0) {
      play("block");
      return;
    }
    ship.hp -= dmg;
    ship.inv = 900;
    play("hurt");
    burst(ship.x, ship.y, "#e0162b", 6);
    if (ship.hp <= 0) {
      ship.hp = 0;
      phase = "lost";
      phaseT = 0;
    }
  };

  const spawn = () => {
    const r = Math.random();
    const t = wavesT / WAVES;
    if (r < 0.4) {
      enemies.push({ kind: "error", x: rnd(4, W - 16), y: -10, w: 12, h: 9, hp: 3, t: 0, vx: rnd(-8, 8), vy: rnd(10, 16), fire: rnd(900, 1600), tele: 0, base: 0 });
    } else if (r < 0.75 || t < 0.2) {
      const base = rnd(10, W - 10);
      enemies.push({ kind: "wheel", x: base, y: -8, w: 7, h: 7, hp: 2, t: 0, vx: 0, vy: rnd(22, 30), fire: 0, tele: 0, base });
    } else {
      enemies.push({ kind: "cursor", x: rnd(6, W - 10), y: 4, w: 5, h: 7, hp: 1, t: 0, vx: 0, vy: 0, fire: 0, tele: 700, base: 0 });
    }
  };

  const updateBoss = (dt: number) => {
    boss.t += dt;
    if (boss.hurt > 0) boss.hurt -= dt;
    if (boss.dead > 0) return;
    const mouth = () => boss.x + boss.w / 2;
    if (boss.state === "enter") {
      boss.y += 18 * (dt / 1000);
      if (boss.y >= 12) {
        boss.y = 12;
        boss.state = "move";
        boss.t = 0;
        boss.wait = 1200;
      }
      return;
    }
    if (boss.state === "move" || boss.state === "rest") {
      boss.x += boss.dir * 16 * (dt / 1000);
      if (boss.x < 2 || boss.x + boss.w > W - 2) boss.dir *= -1;
      boss.x = clamp(boss.x, 2, W - 2 - boss.w);
      if (boss.t > boss.wait) {
        const pick = ["rain", "chomp", "rain", "links", "chomp"][Math.floor(Math.random() * 5)];
        boss.attack = pick;
        boss.state = "tele";
        boss.t = 0;
        boss.wait = pick === "chomp" ? 850 : 700;
        boss.col = clamp(ship.x, 6, W - 6);
      }
      return;
    }
    if (boss.state === "tele") {
      // For a chomp it lines its mouth up over you, slowly, before biting.
      if (boss.attack === "chomp") boss.x += clamp(boss.col - mouth(), -0.8, 0.8);
      boss.x = clamp(boss.x, 2, W - 2 - boss.w);
      if (boss.t > boss.wait) {
        boss.state = "act";
        boss.t = 0;
        if (boss.attack === "rain") {
          for (let i = -2; i <= 2; i++) bullets.push({ x: mouth() - 1, y: boss.y + boss.h, w: 3, h: 3, vx: i * 16, vy: 46, mine: false });
          play("shoot");
          boss.wait = 300;
        } else if (boss.attack === "links") {
          for (let i = 0; i < 3; i++)
            enemies.push({ kind: "cursor", x: boss.x + 6 + i * (boss.w / 3), y: boss.y + boss.h, w: 5, h: 7, hp: 1, t: 0, vx: 0, vy: 0, fire: 0, tele: 700 + i * 200, base: 0 });
          boss.wait = 400;
        } else {
          play("boom");
          boss.wait = 380;
        }
      }
      return;
    }
    if (boss.state === "act") {
      if (boss.attack === "chomp") {
        boss.jaw = Math.min(1, boss.t / 120);
        const bite = { x: mouth() - 8, y: boss.y + boss.h, w: 16, h: H };
        if (overlap(bite, shipBox())) hurt(25);
      }
      if (boss.t > boss.wait) {
        boss.jaw = 0;
        boss.state = "rest";
        boss.t = 0;
        boss.wait = rnd(700, 1100);
      }
    }
  };

  const update = (dt: number, input: Input) => {
    dt = Math.min(dt, 50);
    clock += dt;
    phaseT += dt;
    for (const d of debris) {
      d.y += d.v * (dt / 1000) * (phase === "won" ? 0 : 1);
      if (d.y > H) {
        d.y = -3;
        d.x = rnd(0, W);
      }
    }
    sparks = sparks.filter((s) => (s.t -= dt) > 0);
    for (const s of sparks) {
      s.x += s.vx * (dt / 1000);
      s.y += s.vy * (dt / 1000);
    }

    if (phase === "intro" || phase === "lost") {
      if (input.action) {
        input.action = false;
        press("primary");
      }
      return;
    }
    if (phase === "won") {
      if (phaseT > 1300 && boss.dead > 0) o.complete();
      return;
    }

    // Ship.
    if (ship.inv > 0) ship.inv -= dt;
    const sp = 70 * (dt / 1000);
    ship.x = clamp(ship.x + ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * sp, 4, W - 4);
    ship.y = clamp(ship.y + ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * sp, H * 0.35, H - 5);
    input.jump = false;
    if (ship.shield > 0) {
      ship.shield -= dt;
      if (ship.shield <= 0) ship.cool = SHIELD_COOL;
    } else if (ship.cool > 0) ship.cool -= dt;
    if (input.action) {
      input.action = false;
      if (ship.shield <= 0 && ship.cool <= 0) {
        ship.shield = SHIELD_ON;
        play("shield");
      }
    }
    ship.fire -= dt;
    if (ship.fire <= 0) {
      ship.fire = 170;
      bullets.push({ x: ship.x - 1, y: ship.y - 5, w: 2, h: 3, vx: 0, vy: -170, mine: true });
      play("shoot");
    }

    // Enemies.
    if (phase === "waves") {
      wavesT += dt;
      spawnT -= dt;
      if (spawnT <= 0 && wavesT < WAVES) {
        spawn();
        spawnT = Math.max(520, 1150 - wavesT / 70);
      }
      // The last stragglers clear out quickly before the boss arrives.
      if (wavesT >= WAVES) for (const e of enemies) if (e.kind !== "cursor") e.vy = Math.max(e.vy, 70);
      if (wavesT >= WAVES && enemies.length === 0) {
        phase = "boss";
        phaseT = 0;
        checkpointBoss = true;
        o.save(1);
        play("level");
      }
    }
    if (phase === "boss") updateBoss(dt);

    for (const e of enemies) {
      e.t += dt;
      if (e.kind === "error") {
        e.x = clamp(e.x + e.vx * (dt / 1000), 1, W - e.w - 1);
        if (e.x <= 1 || e.x >= W - e.w - 1) e.vx *= -1;
        e.y += e.vy * (dt / 1000);
        e.fire -= dt;
        // A "!" shows for a moment before every shot.
        if (e.fire <= 0 && e.y > 2) {
          bullets.push({ x: e.x + e.w / 2 - 1, y: e.y + e.h, w: 3, h: 3, vx: clamp((ship.x - e.x) * 0.25, -18, 18), vy: 50, mine: false });
          e.fire = rnd(1500, 2300);
        }
      } else if (e.kind === "wheel") {
        e.y += e.vy * (dt / 1000);
        e.x = e.base + Math.sin(e.t / 420) * 14;
      } else {
        // A cursor aims (a dotted line shows where), then dives.
        if (e.tele > 0) {
          e.tele -= dt;
          e.aim = { x: ship.x, y: ship.y };
          if (e.tele <= 0) {
            const dx = e.aim.x - e.x;
            const dy = e.aim.y - e.y;
            const len = Math.hypot(dx, dy) || 1;
            e.vx = (dx / len) * 110;
            e.vy = (dy / len) * 110;
          }
        } else {
          e.x += e.vx * (dt / 1000);
          e.y += e.vy * (dt / 1000);
        }
      }
      if (overlap(e, shipBox())) {
        hurt(20);
        e.hp = 0;
        burst(e.x + e.w / 2, e.y + e.h / 2, "#fff7e6", 5);
      }
    }

    for (const b of bullets) {
      b.x += b.vx * (dt / 1000);
      b.y += b.vy * (dt / 1000);
      if (b.mine) {
        for (const e of enemies) {
          if (e.hp > 0 && overlap(b, e)) {
            e.hp--;
            b.y = -99;
            if (e.hp <= 0) {
              play("hit");
              burst(e.x + e.w / 2, e.y + e.h / 2, e.kind === "error" ? "#d6337a" : "#ffe800", 6);
            }
          }
        }
        if (phase === "boss" && boss.state !== "enter" && boss.dead === 0 && overlap(b, boss)) {
          b.y = -99;
          boss.hp--;
          boss.hurt = 70;
          if (boss.hp <= 0) {
            boss.dead = 1;
            phase = "won";
            phaseT = 0;
            play("boom");
            for (let i = 0; i < 6; i++) burst(boss.x + rnd(0, boss.w), boss.y + rnd(0, boss.h), i % 2 ? "#ffe800" : "#d6337a", 6);
          }
        }
      } else if (overlap(b, shipBox())) {
        hurt(20);
        b.y = H + 99;
      }
    }
    // A raised shield also eats what it touches.
    if (ship.shield > 0) bullets = bullets.filter((b) => b.mine || Math.hypot(b.x - ship.x, b.y - ship.y) > 8);
    bullets = bullets.filter((b) => b.y > -10 && b.y < H + 10 && b.x > -10 && b.x < W + 10);
    enemies = enemies.filter((e) => e.hp > 0 && e.y < H + 12 && e.x > -12 && e.x < W + 12);
  };

  // --------------------------------------------------------------- drawing
  const drawEnemy = (ctx: CanvasRenderingContext2D, e: Enemy) => {
    const x = Math.round(e.x);
    const y = Math.round(e.y);
    if (e.kind === "error") {
      ctx.fillStyle = "#3a2238"; ctx.fillRect(x, y, e.w, e.h);
      ctx.fillStyle = "#fff7e6"; ctx.fillRect(x + 1, y + 2, e.w - 2, e.h - 3);
      ctx.fillStyle = "#d6337a"; ctx.fillRect(x + 1, y + 1, e.w - 2, 1);
      ctx.fillStyle = "#e0162b"; ctx.fillRect(x + 4, y + 3, 1, 3); ctx.fillRect(x + 4, y + 7, 1, 1);
      ctx.fillStyle = "#3a2238"; ctx.fillRect(x + 7, y + 4, 3, 1); ctx.fillRect(x + 7, y + 6, 2, 1);
      if (e.fire < 350) drawText(ctx, "!", x + e.w / 2 - 1, y - 6, "#ffe800");
    } else if (e.kind === "wheel") {
      const a = o.reduced ? 0 : Math.floor(e.t / 90) % 8;
      const pts = [[3, 0], [5, 1], [6, 3], [5, 5], [3, 6], [1, 5], [0, 3], [1, 1]];
      pts.forEach(([px, py], i) => {
        ctx.fillStyle = i === a ? "#ffe800" : (i + 8 - a) % 8 < 3 ? "#d6337a" : "#5a4a6a";
        ctx.fillRect(x + px, y + py, 1, 1);
      });
    } else {
      if (e.tele > 0 && e.aim) {
        ctx.fillStyle = "rgba(224,22,43,0.55)";
        const n = 14;
        for (let i = 1; i < n; i += 2) ctx.fillRect(Math.round(e.x + (e.aim.x - e.x) * (i / n)), Math.round(e.y + (e.aim.y - e.y) * (i / n)), 1, 1);
      }
      ctx.fillStyle = "#121110";
      ctx.fillRect(x, y, 1, 7); ctx.fillRect(x + 1, y + 1, 1, 5); ctx.fillRect(x + 2, y + 2, 1, 3); ctx.fillRect(x + 3, y + 3, 1, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 1, y + 2, 1, 3); ctx.fillRect(x + 2, y + 3, 1, 1);
    }
  };

  const drawBoss = (ctx: CanvasRenderingContext2D) => {
    if (phase !== "boss" && !(phase === "won" && phaseT < 600)) return;
    const x = Math.round(boss.x);
    const y = Math.round(boss.y);
    const w = boss.w;
    const h = boss.h;
    const lit = boss.hurt > 0 && !o.reduced;
    // A browser window: frame, title bar, three buttons, a cracked page.
    ctx.fillStyle = "#121110"; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = lit ? "#ffffff" : "#fff7e6"; ctx.fillRect(x, y + 5, w, h - 5);
    ctx.fillStyle = "#3a2238"; ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = "#e0162b"; ctx.fillRect(x + 2, y + 1, 3, 3);
    ctx.fillStyle = "#ffe800"; ctx.fillRect(x + 6, y + 1, 3, 3);
    ctx.fillStyle = "#fff7e6"; ctx.fillRect(x + 12, y + 1, Math.max(4, w - 16), 3);
    drawText(ctx, "404", x + 13, y, "#3a2238");
    // Cracks.
    ctx.fillStyle = "#3a2238";
    for (let i = 0; i < 8; i++) ctx.fillRect(x + Math.round(w * 0.15) + i * 2, y + 6 + ((i * 3) % 7), 1, 2);
    // Eyes: they glow before it fires.
    const glow = boss.state === "tele" && boss.attack !== "chomp";
    const ex = [x + Math.round(w * 0.3) - 2, x + Math.round(w * 0.7) - 2];
    for (const e of ex) {
      ctx.fillStyle = "#121110"; ctx.fillRect(e, y + 9, 5, 5);
      ctx.fillStyle = glow ? "#ffe800" : "#ffffff"; ctx.fillRect(e + 1, y + 10, 3, 3);
      ctx.fillStyle = "#e0162b"; ctx.fillRect(e + 2 + Math.sign(ship.x - (e + 2)), y + 11, 1, 1);
    }
    // Teeth, and the jaw that drops when it bites.
    const mx = x + Math.round(w / 2) - 8;
    const jawY = y + h - 6 + Math.round(boss.jaw * 6);
    ctx.fillStyle = "#121110"; ctx.fillRect(mx, y + h - 7, 16, 7 + Math.round(boss.jaw * 6));
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(mx + 1 + i * 4, y + h - 7, 2, 2);
      ctx.fillRect(mx + 1 + i * 4, jawY + 3, 2, 2);
    }
    // The bite is shown before it lands: a dotted column under the mouth.
    if (boss.state === "tele" && boss.attack === "chomp") {
      ctx.fillStyle = "rgba(224,22,43,0.55)";
      const cx = x + w / 2;
      for (let yy = y + h + 2; yy < H; yy += 4) {
        ctx.fillRect(Math.round(cx - 8), yy, 2, 2);
        ctx.fillRect(Math.round(cx + 6), yy, 2, 2);
      }
      drawText(ctx, "MOVE!", Math.round(cx - 9), Math.min(H - 8, y + h + 10), "#e0162b");
    }
    if (boss.state === "act" && boss.attack === "chomp") {
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(Math.round(x + w / 2 - 8), y + h, 16, H);
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.translate(arena.x, arena.y);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    if (phase === "won" && phaseT > 600) {
      // The garden returns through the hole in the internet.
      ctx.restore();
      return;
    }

    // The broken internet: a dark page, a scrolling grid, falling fragments.
    ctx.fillStyle = "#16131f";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#221d33";
    const off = Math.floor((clock / 60) % 8);
    for (let y = off - 8; y < H; y += 8) ctx.fillRect(0, y, W, 1);
    for (let x = 0; x < W; x += 8) ctx.fillRect(x, 0, 1, H);
    for (const d of debris) {
      ctx.fillStyle = d.c;
      ctx.fillRect(Math.round(d.x), Math.round(d.y), d.s, d.s);
    }

    for (const e of enemies) drawEnemy(ctx, e);
    drawBoss(ctx);
    for (const b of bullets) {
      ctx.fillStyle = b.mine ? "#ffe800" : "#e0162b";
      ctx.fillRect(Math.round(b.x), Math.round(b.y), b.w, b.h);
    }
    // The ship: the snake's white segments, its red eyes up front.
    if (phase !== "lost" && !(ship.inv > 0 && Math.floor(clock / 90) % 2 && !o.reduced)) {
      const sx = Math.round(ship.x);
      const sy = Math.round(ship.y);
      ctx.fillStyle = "#000000";
      ctx.fillRect(sx - 4, sy - 1, 9, 5);
      ctx.fillRect(sx - 1, sy - 4, 3, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx - 3, sy, 7, 3);
      ctx.fillRect(sx, sy - 3, 1, 3);
      ctx.fillStyle = "#e0162b";
      ctx.fillRect(sx - 1, sy, 1, 1);
      ctx.fillRect(sx + 1, sy, 1, 1);
      ctx.fillRect(sx - 1, sy + 3, 3, 1 + (Math.floor(clock / 100) % 2));
      if (ship.shield > 0) {
        ctx.fillStyle = "rgba(255,232,0,0.45)";
        ctx.fillRect(sx - 6, sy - 6, 13, 1);
        ctx.fillRect(sx - 6, sy + 6, 13, 1);
        ctx.fillRect(sx - 6, sy - 6, 1, 13);
        ctx.fillRect(sx + 6, sy - 6, 1, 13);
      }
    }
    for (const s of sparks) {
      ctx.fillStyle = s.c;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
    }

    // HUD: health, shield charge, boss health.
    const bw = Math.floor((W - 12) / 2);
    drawBar(ctx, 4, H - 16, bw, ship.hp / 100, "#2e7b45", "SHIP");
    const charge = ship.shield > 0 ? ship.shield / SHIELD_ON : ship.cool > 0 ? 1 - ship.cool / SHIELD_COOL : 1;
    drawBar(ctx, W - 4 - bw, H - 16, bw, charge, ship.shield > 0 ? "#ffe800" : ship.cool > 0 ? "#9aa3ad" : "#ffe800", ship.shield > 0 ? "SHIELD ON" : ship.cool > 0 ? `SHIELD ${Math.ceil(ship.cool / 1000)}S` : "SHIELD READY", true);
    if (phase === "boss") {
      drawBar(ctx, 4, 2, W - 8, boss.hp / boss.max, "#d6337a");
      if (boss.state === "enter") drawCentred(ctx, "THE 404 HAS ARRIVED", W / 2, 46, W - 10, "#ffe36e");
    } else if (phase === "waves") {
      drawBar(ctx, 4, 2, W - 8, Math.min(1, wavesT / WAVES), "#7fd0ef");
    }

    const card = (lines: [string, string, number][]) => {
      ctx.fillStyle = "rgba(58,34,56,0.86)";
      ctx.fillRect(4, 26, W - 8, 58);
      let y = 32;
      for (const [text, colour, scale] of lines) y += drawCentred(ctx, text, W / 2, y, W - 14, colour, scale) + 3;
    };
    if (phase === "intro") {
      card([
        ["LEVEL 3", "#ffe36e", 1],
        ["ESCAPE FROM THE BROKEN INTERNET", "#ffffff", 1],
        ["ARROWS FLY. GUNS FIRE BY THEMSELVES. SPACE RAISES THE SHIELD.", "#fff7e6", 1],
        [checkpointBoss ? "CHECKPOINT: THE 404" : "THE SNAKE IS A SHIP NOW.", "#ffd3e3", 1],
      ]);
    } else if (phase === "lost") {
      card([
        ["SHIP DOWN", "#ffe36e", 1],
        ["THE INTERNET IS STILL BROKEN.", "#ffffff", 1],
        [checkpointBoss ? "RETRY FROM THE 404." : "RETRY THE ESCAPE.", "#ffd3e3", 1],
      ]);
    }
    ctx.restore();
  };

  const ui = (): Ui => {
    if (phase === "intro") return { line: "Level 3: escape the broken internet", buttons: [{ id: "primary", label: "Launch", wide: true }] };
    if (phase === "lost") return { line: "Ship down. Try again?", buttons: [{ id: "primary", label: "Retry", wide: true }] };
    if (phase === "won") return { line: "THE 404 is offline.", buttons: [{ id: "shield", label: "Shield", wide: true, disabled: true }] };
    const ready = ship.shield <= 0 && ship.cool <= 0;
    const label = ship.shield > 0 ? "Shield on" : ready ? "Shield" : `Shield ${Math.ceil(ship.cool / 1000)}s`;
    return {
      line: `${phase === "boss" ? `THE 404 ${boss.hp}` : "Escaping"} · Ship ${Math.ceil(ship.hp)} · Shield ${ready ? "ready" : ship.shield > 0 ? "on" : "charging"}`,
      buttons: [{ id: "shield", label, wide: true, disabled: !ready }],
    };
  };

  const press = (id: string) => {
    if (id === "primary" && (phase === "intro" || phase === "lost")) {
      resetShip();
      phase = checkpointBoss ? "boss" : "waves";
      phaseT = 0;
      play("select");
    } else if (id === "shield") pending = true;
  };

  return {
    update(dt, input) {
      if (pending) {
        input.action = true;
        pending = false;
      }
      update(dt, input);
    },
    draw,
    ui,
    press,
    debug: {
      state: () => ({ phase, wavesT, enemies: enemies.map((e) => e.kind), ship: { ...ship }, boss: { hp: boss.hp, state: boss.state, attack: boss.attack } }),
      skipWaves: () => (wavesT = WAVES),
      bossHp: (n: number) => (boss.hp = n),
      shipHp: (n: number) => (ship.hp = n),
    },
    resize(a) {
      arena = a;
      W = a.w;
      H = a.h;
      ship.x = clamp(ship.x, 4, W - 4);
      ship.y = clamp(ship.y, H * 0.35, H - 5);
      boss.w = Math.max(44, Math.round(W * 0.66));
      boss.x = clamp(boss.x, 2, Math.max(2, W - 2 - boss.w));
      seedDebris();
    },
  };
}
