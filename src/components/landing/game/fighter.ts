import { play } from "@/lib/sfx";
import {
  ARENA,
  clamp,
  drawBar,
  drawCentred,
  drawFighter,
  drawText,
  overlap,
  type Arena,
  type Input,
  type Stage,
  type StageOptions,
  type Ui,
} from "./core";

/**
 * LEVEL 2 — THE ODD TOURNAMENT.
 *
 * A side-view fight against five opponents, one at a time. Every attack is
 * announced: the opponent winds up with a "!" over its head and a marker on
 * the floor where it will land, then hits, then stands dazed for a moment,
 * which is the opening. Later opponents are harder because their patterns
 * are new and their openings shorter, not because they have more health.
 *
 * Controls: left/right move, up jumps, down blocks, Space or the ATTACK
 * button attacks. The fighter always turns to face the opponent.
 */

type Box = { x: number; y: number; w: number; h: number };
type Shot = Box & { vx: number; vy: number; g: number; dmg: number; kind: "pipe" | "wave" | "star" | "coin" | "popup" | "beam"; ttl: number; ground?: boolean };
type Mark = { x: number; w: number; t: number; kind: "drop" | "line" | "beamLow" | "beamHigh" };
type Phase = "intro" | "fight" | "ko" | "lost" | "crack";

type Foe = {
  name: string;
  intro: string;
  outro: string;
  hp: number;
  w: number;
  h: number;
  /** Time between attacks, ms. */
  rest: [number, number];
  /** How long the opening after an attack lasts, ms. */
  open: number;
  attacks: string[];
};

const FOES: Foe[] = [
  { name: "PIPE PANIC", intro: "FIXES LEAKS. CAUSES THEM TOO.", outro: "PIPES: PUT AWAY.", hp: 90, w: 11, h: 17, rest: [1100, 1700], open: 900, attacks: ["throw", "throw", "stomp"] },
  { name: "MUSHROOM MENACE", intro: "THERE IS NOT MUSHROOM FOR YOU.", outro: "SPORES: SETTLED.", hp: 100, w: 15, h: 15, rest: [1000, 1500], open: 850, attacks: ["slam", "slam", "charge"] },
  { name: "NEON NINJA", intro: "FAST. GLOWY. VERY PREDICTABLE.", outro: "NEON: SWITCHED OFF.", hp: 100, w: 9, h: 16, rest: [800, 1300], open: 950, attacks: ["dash", "dash", "stars"] },
  { name: "KING CROAK", intro: "ROYALTY. MOSTLY TONGUE.", outro: "THE KING HAS CROAKED.", hp: 115, w: 24, h: 18, rest: [900, 1400], open: 800, attacks: ["tongue", "coins", "tongue", "coins"] },
  { name: "THE ALGORITHM", intro: "IT KNOWS WHAT YOU CLICKED.", outro: "THE ALGORITHM: UNSUBSCRIBED.", hp: 130, w: 20, h: 22, rest: [800, 1200], open: 700, attacks: ["popups", "beam", "glitch", "beam"] },
];

const P = { speed: 46, jump: 128, g: 320, hp: 100, dmg: 5, open: 9 };

export function createFighter(o: StageOptions): Stage {
  let arena: Arena = o.arena;
  let W = arena.w;
  let H = arena.h;
  let ground = H - 8;
  const night = o.night;

  let index = clamp(o.checkpoint, 0, FOES.length - 1);
  let phase: Phase = "intro";
  let phaseT = 0;
  let clock = 0;

  const me = { x: 0, y: 0, vy: 0, facing: 1, hp: P.hp, atk: -1, cool: 0, hurt: 0, inv: 0, hitDone: false, block: false, walking: false };
  const foe = {
    x: 0, y: 0, vy: 0, facing: -1, hp: 0, state: "idle" as "idle" | "tele" | "act" | "open" | "hurt",
    t: 0, wait: 0, attack: "", hurt: 0, guard: 0, tx: 0, dashDir: 0, tongue: 0, hop: 0, ghost: [] as { x: number; y: number }[], hidden: false,
  };
  let shots: Shot[] = [];
  let marks: Mark[] = [];
  let sparks: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [];
  let shake = 0;

  const def = () => FOES[index];
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  const reset = () => {
    me.x = Math.round(W * 0.25);
    me.y = ground;
    me.vy = 0;
    me.hp = P.hp;
    me.atk = -1;
    me.cool = 0;
    me.hurt = 0;
    me.inv = 0;
    foe.x = Math.round(W * 0.72);
    foe.y = ground;
    foe.vy = 0;
    foe.hp = def().hp;
    foe.state = "idle";
    foe.t = 0;
    foe.wait = 1200;
    foe.hurt = 0;
    foe.tongue = 0;
    foe.hidden = false;
    foe.ghost = [];
    shots = [];
    marks = [];
    sparks = [];
  };
  reset();

  const meBox = (): Box => {
    const crouch = me.block ? 3 : 0;
    return { x: me.x - 3, y: me.y - 17 + crouch, w: 7, h: 17 - crouch };
  };
  const foeBox = (): Box => {
    const d = def();
    return { x: foe.x - d.w / 2, y: foe.y - d.h, w: d.w, h: d.h };
  };

  const burst = (x: number, y: number, c: string, n = 6) => {
    for (let i = 0; i < n; i++) sparks.push({ x, y, vx: rnd(-40, 40), vy: rnd(-60, -10), t: 400, c });
  };

  /** Damage to the player from a source at x. Blocking facing it takes a fifth. */
  const hitMe = (dmg: number, fromX: number) => {
    if (me.inv > 0 || phase !== "fight") return;
    const facingIt = Math.sign(fromX - me.x) === me.facing || Math.abs(fromX - me.x) < 2;
    if (me.block && facingIt && me.y >= ground) {
      me.hp -= Math.ceil(dmg * 0.2);
      me.inv = 250;
      play("block");
      burst(me.x + me.facing * 4, me.y - 10, "#ffe36e", 3);
    } else {
      me.hp -= dmg;
      me.inv = 700;
      me.hurt = 260;
      me.vy = -50;
      me.x = clamp(me.x - Math.sign(fromX - me.x || 1) * 6, 6, W - 6);
      play("hurt");
      if (!o.reduced) shake = 120;
      burst(me.x, me.y - 10, "#e0162b", 5);
    }
    if (me.hp <= 0) {
      me.hp = 0;
      phase = "lost";
      phaseT = 0;
      shots = [];
      marks = [];
    }
  };

  // ------------------------------------------------------------ opponents
  const begin = (attack: string) => {
    foe.attack = attack;
    foe.state = "tele";
    foe.t = 0;
    const d = def();
    const tele: Record<string, number> = { throw: 600, stomp: 550, slam: 650, charge: 550, dash: 650, stars: 500, tongue: 650, coins: 700, popups: 700, beam: 750, glitch: 600 };
    foe.wait = tele[attack] ?? 600;
    if (attack === "slam" || attack === "stomp") {
      foe.tx = clamp(me.x, d.w, W - d.w);
      marks.push({ x: foe.tx - d.w / 2, w: d.w, t: foe.wait + 500, kind: "drop" });
      foe.vy = attack === "slam" ? -170 : -140;
      foe.y -= 1;
    }
    if (attack === "dash") {
      foe.dashDir = me.x > foe.x ? 1 : -1;
      foe.tx = me.x + foe.dashDir * 28;
      marks.push({ x: Math.min(foe.x, foe.tx), w: Math.abs(foe.tx - foe.x), t: foe.wait, kind: "line" });
    }
    if (attack === "coins" || attack === "popups") {
      const n = attack === "coins" ? 3 : 4;
      const spots = [clamp(me.x, 6, W - 6)];
      while (spots.length < n) {
        const s = rnd(8, W - 8);
        if (spots.every((p) => Math.abs(p - s) > 12)) spots.push(s);
      }
      for (const s of spots) marks.push({ x: s - 4, w: 8, t: foe.wait + 900, kind: "drop" });
      foe.tx = 0;
      (foe as unknown as { spots: number[] }).spots = spots;
    }
    if (attack === "beam") {
      const low = Math.random() < 0.5;
      foe.tx = low ? 1 : 0;
      marks.push({ x: 0, w: W, t: foe.wait, kind: low ? "beamLow" : "beamHigh" });
    }
    if (attack === "glitch") foe.hidden = false;
  };

  const act = () => {
    const d = def();
    foe.state = "act";
    foe.t = 0;
    const dir = me.x > foe.x ? 1 : -1;
    switch (foe.attack) {
      case "throw":
        shots.push({ x: foe.x + dir * 4, y: foe.y - 16, w: 6, h: 3, vx: dir * rnd(55, 75), vy: -95, g: 230, dmg: 10, kind: "pipe", ttl: 3000 });
        foe.wait = 250;
        play("jump");
        break;
      case "stomp":
      case "slam":
        foe.wait = 2000; // ends on landing
        break;
      case "charge":
        foe.dashDir = dir;
        foe.wait = 380;
        break;
      case "dash":
        foe.wait = 2000; // ends at the far wall
        break;
      case "stars":
        for (const dy of [-12, -4]) shots.push({ x: foe.x + dir * 5, y: foe.y + dy, w: 3, h: 3, vx: dir * 95, vy: 0, g: 0, dmg: 8, kind: "star", ttl: 2500 });
        foe.wait = 300;
        play("shoot");
        break;
      case "tongue":
        foe.tongue = 0.001;
        foe.wait = 700;
        play("jump");
        break;
      case "coins":
      case "popups": {
        const spots = (foe as unknown as { spots: number[] }).spots ?? [];
        spots.forEach((s, i) =>
          shots.push({ x: s - 3, y: -8 - i * 10, w: foe.attack === "coins" ? 6 : 8, h: foe.attack === "coins" ? 6 : 7, vx: 0, vy: 40, g: 160, dmg: foe.attack === "coins" ? 8 : 9, kind: foe.attack === "coins" ? "coin" : "popup", ttl: 3000 })
        );
        foe.wait = 900;
        break;
      }
      case "beam":
        shots.push({ x: 0, y: foe.tx ? ground - 5 : ground - 17, w: W, h: 4, vx: 0, vy: 0, g: 0, dmg: 14, kind: "beam", ttl: 260 });
        foe.wait = 300;
        play("boom");
        break;
      case "glitch":
        // Vanish, then reappear behind the fighter and swipe.
        foe.x = clamp(me.x - me.facing * 16, d.w / 2 + 2, W - d.w / 2 - 2);
        foe.y = ground;
        foe.wait = 260;
        break;
    }
  };

  const updateFoe = (dt: number) => {
    const d = def();
    foe.t += dt;
    if (foe.hurt > 0) foe.hurt -= dt;
    if (foe.guard > 0) foe.guard -= dt;
    foe.facing = me.x > foe.x ? 1 : -1;
    const ninja = index === 2;
    if (ninja) {
      foe.ghost.unshift({ x: foe.x, y: foe.y });
      foe.ghost.length = Math.min(foe.ghost.length, o.reduced ? 0 : 4);
    }

    // Airborne foes fall.
    const airborne = foe.y < ground || foe.vy < 0;
    if (airborne) {
      foe.vy += P.g * (dt / 1000);
      foe.y += foe.vy * (dt / 1000);
      if (foe.state === "tele" || foe.state === "idle" || (foe.state === "act" && (foe.attack === "slam" || foe.attack === "stomp"))) {
        foe.x += clamp(foe.tx - foe.x, -1.8, 1.8);
      }
      if (foe.y >= ground) {
        foe.y = ground;
        foe.vy = 0;
        if (foe.state === "act" && (foe.attack === "slam" || foe.attack === "stomp")) {
          play("boom");
          if (!o.reduced) shake = 140;
          if (overlap(foeBox(), meBox())) hitMe(12, foe.x);
          if (foe.attack === "slam") {
            for (const dir of [-1, 1]) shots.push({ x: foe.x + dir * (d.w / 2), y: ground - 4, w: 6, h: 4, vx: dir * 70, vy: 0, g: 0, dmg: 10, kind: "wave", ttl: 2400, ground: true });
          }
          foe.state = "open";
          foe.t = 0;
          foe.wait = d.open;
        }
      }
    }

    if (foe.state === "idle") {
      // Personality in the footwork.
      const dist = me.x - foe.x;
      const want = index === 3 ? 24 : index === 4 ? 18 : 14;
      const speed = index === 2 ? 30 : index === 3 ? 12 : 20;
      if (Math.abs(dist) < want - 4) foe.x -= Math.sign(dist) * speed * (dt / 1000);
      else if (Math.abs(dist) > want + 10) foe.x += Math.sign(dist) * speed * (dt / 1000);
      // Pinned against a wall, it leaps over the fighter to open space.
      const nearWall = foe.x < d.w + 6 || foe.x > W - d.w - 6;
      if (nearWall && Math.abs(dist) < 26 && foe.y >= ground && foe.t > 300) {
        foe.vy = index === 3 ? -150 : -165;
        foe.tx = foe.x < W / 2 ? W - d.w - 10 : d.w + 10;
        foe.y -= 1;
        foe.t = Math.min(foe.t, foe.wait - 500);
      }
      // Pipe Panic and the mushroom bounce about.
      foe.hop -= dt;
      if ((index === 0 || index === 1) && foe.hop <= 0 && foe.y >= ground) {
        foe.vy = index === 1 ? -70 : -100;
        foe.tx = foe.x + rnd(-14, 14);
        foe.hop = rnd(700, 1300);
        foe.y -= 1;
      }
      foe.x = clamp(foe.x, d.w / 2 + 2, W - d.w / 2 - 2);
      if (foe.t > foe.wait && foe.y >= ground) {
        begin(d.attacks[Math.floor(Math.random() * d.attacks.length)]);
      }
    } else if (foe.state === "tele") {
      if (foe.t > foe.wait && !(foe.attack === "slam" || foe.attack === "stomp") ) act();
      else if ((foe.attack === "slam" || foe.attack === "stomp") && foe.t > foe.wait * 0.5 && foe.vy > -10) {
        // Hang at the top of the jump, then come down on the marker.
        act();
        foe.vy = 60;
      }
    } else if (foe.state === "act") {
      if (foe.attack === "charge") {
        foe.x += foe.dashDir * 110 * (dt / 1000);
        if (overlap(foeBox(), meBox())) hitMe(10, foe.x - foe.dashDir * 5);
      }
      if (foe.attack === "dash") {
        foe.x += foe.dashDir * 230 * (dt / 1000);
        if (overlap(foeBox(), meBox())) hitMe(12, foe.x - foe.dashDir * 5);
        // It stops a little way past where the fighter stood, or at the wall.
        if (foe.x <= d.w / 2 + 2 || foe.x >= W - d.w / 2 - 2 || (foe.x - foe.tx) * foe.dashDir > 0) foe.t = foe.wait + 1;
      }
      if (foe.attack === "tongue") {
        const reach = W * 0.62;
        const k = foe.t / foe.wait;
        foe.tongue = k < 0.35 ? (k / 0.35) * reach : k < 0.6 ? reach : Math.max(0, (1 - (k - 0.6) / 0.4) * reach);
        const tip = { x: foe.facing > 0 ? foe.x + 8 : foe.x - 8 - foe.tongue, y: foe.y - 10, w: foe.tongue, h: 3 };
        if (overlap(tip, meBox())) hitMe(12, foe.x);
      }
      if (foe.attack === "glitch" && foe.t > 120 && foe.t < 240) {
        const swipe = { x: foe.facing > 0 ? foe.x : foe.x - 18, y: foe.y - 16, w: 18, h: 14 };
        if (overlap(swipe, meBox())) hitMe(10, foe.x);
      }
      foe.x = clamp(foe.x, d.w / 2 + 2, W - d.w / 2 - 2);
      if (foe.t > foe.wait) {
        foe.state = "open";
        foe.t = 0;
        foe.wait = d.open;
        foe.tongue = 0;
      }
    } else if (foe.state === "open") {
      if (foe.t > foe.wait) {
        foe.state = "idle";
        foe.t = 0;
        foe.wait = rnd(d.rest[0], d.rest[1]);
      }
    }
  };

  // ------------------------------------------------------------- the fight
  const update = (dt: number, input: Input) => {
    dt = Math.min(dt, 50);
    clock += dt;
    phaseT += dt;
    if (shake > 0) shake -= dt;
    sparks = sparks.filter((s) => (s.t -= dt) > 0);
    for (const s of sparks) {
      s.x += s.vx * (dt / 1000);
      s.y += s.vy * (dt / 1000);
      s.vy += 200 * (dt / 1000);
    }
    marks = marks.filter((m) => (m.t -= dt) > 0);

    if (phase === "intro" || phase === "lost") {
      if (input.action) {
        input.action = false;
        press("primary");
      }
      return;
    }
    if (phase === "ko") {
      if (phaseT > 1600) {
        if (index >= FOES.length - 1) {
          phase = "crack";
          phaseT = 0;
          play("boom");
        } else {
          index++;
          o.save(index);
          reset();
          phase = "intro";
          phaseT = 0;
        }
      }
      return;
    }
    if (phase === "crack") {
      if (phaseT > (o.reduced ? 400 : 1500)) o.complete();
      return;
    }

    // Player.
    if (me.inv > 0) me.inv -= dt;
    if (me.hurt > 0) me.hurt -= dt;
    if (me.cool > 0) me.cool -= dt;
    const onGround = me.y >= ground;
    me.facing = foe.x >= me.x ? 1 : -1;
    me.block = input.down && onGround && me.hurt <= 0 && me.atk < 0;
    me.walking = false;
    if (me.hurt <= 0 && !me.block) {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir) {
        me.x += dir * P.speed * (dt / 1000) * (me.atk >= 0 ? 0.3 : 1);
        me.walking = true;
      }
      if (input.jump && onGround) {
        me.vy = -P.jump;
        play("jump");
      }
    }
    input.jump = false;
    if (input.action) {
      input.action = false;
      if (me.atk < 0 && me.cool <= 0 && me.hurt <= 0 && !me.block) {
        me.atk = 0;
        me.hitDone = false;
      }
    }
    if (me.atk >= 0) {
      me.atk += dt;
      if (me.atk > 70 && me.atk < 200 && !me.hitDone && !foe.hidden) {
        const fist = { x: me.facing > 0 ? me.x + 2 : me.x - 13, y: me.y - 13, w: 11, h: 8 };
        if (overlap(fist, foeBox()) && foe.hurt <= 0) {
          me.hitDone = true;
          const opening = foe.state === "open";
          // Outside an opening, opponents often guard. The opening is the time to hit.
          if (!opening && foe.state === "idle" && Math.random() < 0.35 + index * 0.06) {
            play("block");
            burst(me.x + me.facing * 10, me.y - 10, "#9aa3ad", 3);
            foe.x += me.facing * 4;
            foe.guard = 260;
          } else {
            foe.hp -= opening ? P.open : P.dmg;
            foe.hurt = 450;
            foe.x += me.facing * (opening ? 4 : 8);
            play("hit");
            burst(me.x + me.facing * 10, me.y - 10, opening ? "#ffe36e" : "#ffffff", opening ? 7 : 4);
          }
          if (foe.hp <= 0) {
            foe.hp = 0;
            phase = "ko";
            phaseT = 0;
            shots = [];
            marks = [];
            play("level");
          }
        }
      }
      if (me.atk > 300) {
        me.atk = -1;
        me.cool = 60;
      }
    }
    me.vy += P.g * (dt / 1000);
    me.y += me.vy * (dt / 1000);
    if (me.y >= ground) {
      me.y = ground;
      me.vy = 0;
    }
    me.x = clamp(me.x, 5, W - 5);

    if (phase !== "fight") return;
    updateFoe(dt);

    // Projectiles.
    for (const s of shots) {
      s.ttl -= dt;
      s.vy += s.g * (dt / 1000);
      s.x += s.vx * (dt / 1000);
      s.y += s.vy * (dt / 1000);
      if ((s.kind === "coin" || s.kind === "popup" || s.kind === "pipe") && s.y + s.h >= ground) {
        s.ttl = 0;
        burst(s.x + s.w / 2, ground - 2, s.kind === "coin" ? "#f5b83d" : "#ffffff", 3);
      }
      if (s.ttl > 0 && overlap(s, meBox())) {
        // A high beam passes over a fighter crouched behind a block.
        if (s.kind === "beam" && s.y < ground - 12 && me.block) continue;
        hitMe(s.dmg, s.x + s.w / 2);
        if (s.kind !== "beam") s.ttl = 0;
      }
    }
    shots = shots.filter((s) => s.ttl > 0 && s.x > -20 && s.x < W + 20 && s.y < H + 10);
  };

  // --------------------------------------------------------------- drawing
  const drawFoe = (ctx: CanvasRenderingContext2D) => {
    const d = def();
    const x = Math.round(foe.x);
    const y = Math.round(foe.y);
    const f = foe.facing;
    // A short white flash when hit (not repeated), grey while guarding.
    const flash = foe.hurt > 300 && !o.reduced;
    const R = (dx: number, dy: number, w: number, h: number, c: string) => {
      ctx.fillStyle = flash ? "#ffffff" : c;
      const left = f > 0 ? x + dx : x - dx - w;
      ctx.fillRect(Math.round(left), Math.round(y + dy), w, h);
    };
    const ink = "#1b1020";
    const tele = foe.state === "tele";
    const dazed = foe.state === "open";

    if (index === 0) {
      // PIPE PANIC: cap, moustache, overalls, a pipe overhead when winding up.
      R(-4, -6, 3, 6, ink); R(1, -6, 3, 6, ink);
      R(-5, -12, 10, 7, "#2b3a6b"); R(-3, -12, 6, 3, "#e0162b");
      R(-4, -17, 8, 6, "#f1c9a5"); R(-1, -14, 6, 2, "#3a2238");
      R(-5, -19, 9, 3, "#e0162b"); R(2, -18, 4, 2, "#e0162b");
      R(2, -16, 1, 1, ink);
      if (tele && foe.attack === "throw") { R(-2, -25, 2, 7, "#9aa3ad"); R(-4, -26, 6, 2, "#9aa3ad"); }
    } else if (index === 1) {
      // MUSHROOM MENACE: a great spotted cap on stubby legs.
      R(-4, -4, 3, 4, ink); R(1, -4, 3, 4, ink);
      R(-4, -8, 8, 5, "#fff0dc");
      R(1, -7, 1, 2, ink); R(3, -7, 1, 2, ink);
      R(-8, -14, 16, 6, "#e0162b"); R(-6, -16, 12, 2, "#e0162b");
      R(-5, -13, 3, 2, "#fff7e6"); R(2, -15, 3, 2, "#fff7e6"); R(4, -11, 2, 2, "#fff7e6");
    } else if (index === 2) {
      // NEON NINJA, trailing glowing afterimages.
      foe.ghost.forEach((g, i) => {
        ctx.fillStyle = `rgba(255,232,0,${0.3 - i * 0.07})`;
        ctx.fillRect(Math.round(g.x - 3), Math.round(g.y - 16), 7, 16);
      });
      R(-3, -6, 2, 6, ink); R(1, -6, 2, 6, ink);
      R(-3, -12, 7, 7, "#121110");
      R(-3, -16, 7, 5, "#121110"); R(0, -15, 4, 1, "#ffe800");
      R(-6, -15, 3, 1, "#ffe800"); R(-8, -14, 3, 1, "#ffe800");
      if (tele) R(-3, -12, 7, 1, "#ffe800");
    } else if (index === 3) {
      // KING CROAK: huge, green, crowned.
      R(-12, -3, 6, 3, "#245539"); R(6, -3, 6, 3, "#245539");
      R(-11, -14, 22, 12, "#3f9a4e"); R(-9, -6, 18, 4, "#b5e4bb");
      R(-8, -18, 6, 5, "#3f9a4e"); R(3, -18, 6, 5, "#3f9a4e");
      R(-6, -17, 2, 2, ink); R(5, -17, 2, 2, ink);
      R(-4, -23, 9, 4, "#f5b83d"); R(-4, -25, 2, 2, "#f5b83d"); R(0, -25, 2, 2, "#f5b83d"); R(3, -25, 2, 2, "#f5b83d");
      if (tele && foe.attack === "tongue") R(6, -11, 5, 4, "#a81f5b");
      if (foe.tongue > 0) {
        ctx.fillStyle = "#d6337a";
        const tx = f > 0 ? x + 8 : x - 8 - foe.tongue;
        ctx.fillRect(Math.round(tx), y - 10, Math.round(foe.tongue), 3);
        ctx.fillRect(Math.round(f > 0 ? tx + foe.tongue - 2 : tx - 1), y - 11, 3, 5);
      }
    } else {
      // THE ALGORITHM: a stack of screens and pop-ups, corrupted at the edges.
      const jitter = o.reduced ? 0 : Math.floor(clock / 160) % 2;
      R(-10, -22, 20, 9, "#121110"); R(-9, -21, 18, 7, "#3a2238");
      R(-6, -19, 3, 2, "#e0162b"); R(3, -19, 3, 2, "#e0162b");
      R(-8 + jitter, -13, 16, 8, "#fff7e6"); R(-8 + jitter, -13, 16, 2, "#d6337a"); R(5 + jitter, -13, 2, 2, "#ffffff");
      R(-6, -5, 12, 5, "#121110"); R(-4, -4, 8, 1, "#ffe800");
      for (let i = 0; i < 4; i++) {
        const gx = ((Math.floor(clock / 200) + i * 7) % 24) - 12;
        R(gx, -24 + ((i * 9 + Math.floor(clock / 140)) % 24), 2, 2, i % 2 ? "#ffe800" : "#d6337a");
      }
    }
    if (foe.guard > 0) {
      // Guarded: a raised bracket on the side facing the fighter.
      ctx.fillStyle = "#fff7e6";
      const gx = f > 0 ? x + d.w / 2 + 1 : x - d.w / 2 - 3;
      ctx.fillRect(Math.round(gx), y - d.h + 2, 2, d.h - 4);
    }
    // Warning over the head while winding up; stars while dazed.
    if (tele) {
      ctx.fillStyle = "#3a2238";
      ctx.fillRect(x - 2, y - d.h - 10, 5, 8);
      ctx.fillStyle = "#ffe800";
      ctx.fillRect(x - 1, y - d.h - 9, 3, 4);
      ctx.fillRect(x - 1, y - d.h - 4, 3, 1);
    }
    if (dazed) {
      const a = o.reduced ? 0 : clock / 220;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = "#ffe36e";
        ctx.fillRect(Math.round(x + Math.cos(a + i * 2.1) * 6), Math.round(y - d.h - 3 + Math.sin(a + i * 2.1) * 2), 2, 2);
      }
    }
  };

  const drawShot = (ctx: CanvasRenderingContext2D, s: Shot) => {
    const x = Math.round(s.x);
    const y = Math.round(s.y);
    if (s.kind === "pipe") {
      ctx.fillStyle = "#3a2238"; ctx.fillRect(x - 1, y - 1, s.w + 2, s.h + 2);
      ctx.fillStyle = "#9aa3ad"; ctx.fillRect(x, y, s.w, s.h);
    } else if (s.kind === "wave") {
      ctx.fillStyle = "#fff7e6"; ctx.fillRect(x, y + 1, s.w, s.h - 1);
      ctx.fillStyle = "#e0162b"; ctx.fillRect(x + 1, y, s.w - 2, 1);
    } else if (s.kind === "star") {
      ctx.fillStyle = "#ffe800"; ctx.fillRect(x, y + 1, 3, 1); ctx.fillRect(x + 1, y, 1, 3);
    } else if (s.kind === "coin") {
      ctx.fillStyle = "#3a2238"; ctx.fillRect(x, y, s.w, s.h);
      ctx.fillStyle = "#f5b83d"; ctx.fillRect(x + 1, y + 1, s.w - 2, s.h - 2);
      ctx.fillStyle = "#ffe08a"; ctx.fillRect(x + 2, y + 2, 1, 2);
    } else if (s.kind === "popup") {
      ctx.fillStyle = "#3a2238"; ctx.fillRect(x, y, s.w, s.h);
      ctx.fillStyle = "#fff7e6"; ctx.fillRect(x + 1, y + 2, s.w - 2, s.h - 3);
      ctx.fillStyle = "#e0162b"; ctx.fillRect(x + s.w - 3, y + 1, 2, 1);
    } else if (s.kind === "beam") {
      ctx.fillStyle = "#e0162b"; ctx.fillRect(x, y, s.w, s.h);
      ctx.fillStyle = "#ffe800"; ctx.fillRect(x, y + 1, s.w, 1);
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    const pal = night ? ARENA.night : ARENA.day;
    ctx.save();
    const sx = shake > 0 ? (Math.floor(clock / 40) % 2 ? 1 : -1) : 0;
    ctx.translate(arena.x + sx, arena.y);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    // The arena: sky, a ring of far hedges, the lawn floor and its rope line.
    ctx.fillStyle = pal.sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = pal.far;
    for (let x = 0; x < W; x += 6) ctx.fillRect(x, ground - 22 - ((x / 6) % 2) * 2, 6, 24);
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, ground, W, H - ground);
    ctx.fillStyle = pal.groundDark;
    for (let x = (Math.floor(clock / 1000) % 2) * 2; x < W; x += 4) ctx.fillRect(x, ground + 2, 2, 1);
    ctx.fillStyle = pal.line;
    ctx.fillRect(0, ground, W, 1);

    // Warnings on the floor and across the arena.
    for (const m of marks) {
      if (m.kind === "drop") {
        ctx.fillStyle = "rgba(58,34,56,0.55)";
        ctx.fillRect(Math.round(m.x), ground - 1, Math.round(m.w), 2);
        ctx.fillStyle = "#e0162b";
        ctx.fillRect(Math.round(m.x + m.w / 2) - 1, ground - 6, 2, 3);
      } else {
        const y = m.kind === "beamLow" ? ground - 4 : m.kind === "beamHigh" ? ground - 16 : ground - 9;
        ctx.fillStyle = "rgba(224,22,43,0.5)";
        const x0 = m.kind === "line" ? Math.max(0, m.x) : 0;
        const x1 = m.kind === "line" ? Math.min(W, m.x + m.w) : W;
        for (let x = x0; x < x1; x += 6) ctx.fillRect(Math.round(x), y, 3, 1);
        if (m.kind !== "line") drawText(ctx, m.kind === "beamLow" ? "JUMP" : "BLOCK", W - 22, y - 7, "#e0162b");
      }
    }

    if (!foe.hidden && phase !== "crack") drawFoe(ctx);
    const pose = phase === "ko" ? "win" : me.hurt > 0 ? "hurt" : me.atk >= 0 ? "attack" : me.block ? "block" : me.y < ground ? "jump" : me.walking ? "walk" : "idle";
    if (!(me.inv > 0 && me.hurt <= 0 && Math.floor(clock / 90) % 2 && !o.reduced)) drawFighter(ctx, me.x, me.y, me.facing, pose, clock);
    for (const s of shots) drawShot(ctx, s);
    for (const s of sparks) {
      ctx.fillStyle = s.c;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
    }

    // Health bars, readable at the top.
    const bw = Math.floor((W - 12) / 2);
    drawBar(ctx, 4, 3, bw, me.hp / P.hp, "#2e7b45", "YOU");
    drawBar(ctx, W - 4 - bw, 3, bw, foe.hp / def().hp, "#d6337a", `${index + 1}/5`, true);
    drawText(ctx, def().name, Math.round(W / 2 - (def().name.length * 4) / 2), 18, pal.line);

    // Cards.
    const card = (lines: [string, string, number][]) => {
      ctx.fillStyle = "rgba(58,34,56,0.82)";
      ctx.fillRect(4, 28, W - 8, 54);
      let y = 34;
      for (const [text, colour, scale] of lines) y += drawCentred(ctx, text, W / 2, y, W - 14, colour, scale) + 3;
    };
    if (phase === "intro") {
      card([
        [`FIGHT ${index + 1} OF 5`, "#ffe36e", 1],
        [def().name, "#ffffff", W > 120 ? 2 : 1],
        [`"${def().intro}"`, "#ffd3e3", 1],
        [index === 0 ? "ARROWS MOVE, UP JUMPS, DOWN BLOCKS. SPACE ATTACKS." : "WATCH FOR THE ! THEN HIT BACK.", "#fff7e6", 1],
      ]);
    } else if (phase === "ko") {
      card([
        ["K.O.!", "#ffe36e", 2],
        [def().outro, "#ffffff", 1],
      ]);
    } else if (phase === "lost") {
      card([
        ["DOWN, NOT OUT.", "#ffe36e", 1],
        [`${def().name} WINS THIS ROUND.`, "#ffffff", 1],
        ["RETRY THIS FIGHT.", "#ffd3e3", 1],
      ]);
    } else if (phase === "crack") {
      // The arena cracks open.
      const k = Math.min(1, phaseT / (o.reduced ? 400 : 1200));
      ctx.fillStyle = "#121110";
      const cracks = [[0.5, 0], [0.3, 0.3], [0.7, 0.45], [0.45, 0.7], [0.6, 1]];
      for (let i = 0; i < cracks.length - 1; i++) {
        const [ax, ay] = cracks[i];
        const [bx, by] = cracks[i + 1];
        const n = 20;
        for (let j = 0; j < n * Math.min(1, k * (cracks.length - 1) - i); j++) {
          ctx.fillRect(Math.round((ax + (bx - ax) * (j / n)) * W), Math.round((ay + (by - ay) * (j / n)) * H), 2, 2);
        }
      }
      if (k > 0.7) {
        ctx.fillStyle = `rgba(18,17,16,${(k - 0.7) / 0.3})`;
        ctx.fillRect(0, 0, W, H);
      }
      drawCentred(ctx, "THE ARENA IS CRACKING...", W / 2, H / 2 - 4, W - 10, "#ffe36e");
    }
    ctx.restore();
  };

  const ui = (): Ui => {
    if (phase === "intro") return { line: `Fight ${index + 1} of 5: ${def().name}`, buttons: [{ id: "primary", label: "Fight!", wide: true }] };
    if (phase === "lost") return { line: `${def().name} wins. Try again?`, buttons: [{ id: "primary", label: "Retry", wide: true }] };
    if (phase === "ko") return { line: `K.O.! ${def().outro}`, buttons: [{ id: "attack", label: "Attack", wide: true, disabled: true }] };
    if (phase === "crack") return { line: "The arena is cracking…", buttons: [{ id: "attack", label: "Attack", wide: true, disabled: true }] };
    return { line: `You ${Math.ceil(me.hp)} · ${def().name} ${Math.ceil(foe.hp)}`, buttons: [{ id: "attack", label: "Attack", wide: true }] };
  };

  const press = (id: string) => {
    if (id === "primary" && (phase === "intro" || phase === "lost")) {
      reset();
      phase = "fight";
      phaseT = 0;
      play("select");
    } else if (id === "attack" && phase === "fight") {
      pending = true;
    }
  };
  // A click on ATTACK is read on the next update, like a key press.
  let pending = false;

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
      state: () => ({ index, phase, me: { x: me.x, y: me.y, hp: me.hp, block: me.block }, foe: { x: foe.x, hp: foe.hp, state: foe.state, attack: foe.attack }, shots: shots.length, marks: marks.length }),
      foeHp: (n: number) => (foe.hp = n),
      myHp: (n: number) => (me.hp = n),
    },
    resize(a) {
      arena = a;
      W = a.w;
      H = a.h;
      ground = H - 8;
      me.x = clamp(me.x, 5, W - 5);
      me.y = Math.min(me.y, ground);
      foe.x = clamp(foe.x, 10, W - 10);
      foe.y = Math.min(foe.y, ground);
    },
  };
}
