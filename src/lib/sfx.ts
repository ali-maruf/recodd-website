/**
 * Retro click sounds for the whole site and the /book Easter egg.
 *
 * Every sound is synthesised with the Web Audio API (a square or triangle
 * blip and a short envelope), so there are no files to download. Sound is
 * off until a visitor switches it on, the setting is remembered in
 * localStorage, and the AudioContext is only created once a sound is
 * actually played after that, which is always inside a click.
 *
 * One setting serves the site and the game. A rapid run of clicks never
 * stacks: each new sound stops the previous one, and repeats inside 45 ms
 * are dropped.
 */

export type Sfx =
  | "click"
  | "select"
  | "success"
  | "toggle"
  // Game sounds.
  | "eat"
  | "jump"
  | "hit"
  | "hurt"
  | "block"
  | "shoot"
  | "shield"
  | "boom"
  | "level";

const KEY = "recodd:sound";
const EVENT = "recodd:sound";

type Note = { f: number; to?: number; d: number; type?: OscillatorType; v?: number; at?: number };

// Each sound is one to three notes. Frequencies in Hz, durations in seconds.
const BANK: Record<Sfx, Note[]> = {
  click: [{ f: 880, d: 0.035, type: "square", v: 0.05 }],
  select: [
    { f: 660, d: 0.04, type: "square", v: 0.05 },
    { f: 990, d: 0.05, type: "square", v: 0.05, at: 0.045 },
  ],
  success: [
    { f: 523, d: 0.07, type: "square", v: 0.05 },
    { f: 659, d: 0.07, type: "square", v: 0.05, at: 0.08 },
    { f: 1046, d: 0.14, type: "square", v: 0.05, at: 0.16 },
  ],
  toggle: [{ f: 520, to: 780, d: 0.06, type: "triangle", v: 0.08 }],
  eat: [{ f: 700, to: 1100, d: 0.05, type: "square", v: 0.04 }],
  jump: [{ f: 300, to: 620, d: 0.08, type: "square", v: 0.04 }],
  hit: [{ f: 220, to: 90, d: 0.07, type: "square", v: 0.06 }],
  hurt: [{ f: 160, to: 70, d: 0.12, type: "sawtooth", v: 0.04 }],
  block: [{ f: 1200, d: 0.03, type: "triangle", v: 0.06 }],
  shoot: [{ f: 1400, to: 900, d: 0.03, type: "square", v: 0.018 }],
  shield: [{ f: 400, to: 1200, d: 0.16, type: "triangle", v: 0.07 }],
  boom: [{ f: 120, to: 40, d: 0.22, type: "sawtooth", v: 0.05 }],
  level: [
    { f: 392, d: 0.08, type: "square", v: 0.05 },
    { f: 523, d: 0.08, type: "square", v: 0.05, at: 0.09 },
    { f: 784, d: 0.18, type: "square", v: 0.05, at: 0.18 },
  ],
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let voices: OscillatorNode[] = [];
let lastAt = 0;
let lastName = "";

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function setSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  memory = on;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: on }));
  if (!on) stopAll();
}

// Mirrors the stored value, so a blocked localStorage still works per page.
let memory: boolean | null = null;
const enabled = () => (memory === null ? (memory = soundOn()) : memory);

/** Subscribe to the setting, including changes made in another tab. */
export function onSoundChange(fn: (on: boolean) => void): () => void {
  const local = (e: Event) => fn(Boolean((e as CustomEvent).detail));
  const other = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    memory = e.newValue === "on";
    fn(memory);
  };
  window.addEventListener(EVENT, local);
  window.addEventListener("storage", other);
  return () => {
    window.removeEventListener(EVENT, local);
    window.removeEventListener("storage", other);
  };
}

function stopAll() {
  for (const v of voices) {
    try {
      v.stop();
    } catch {
      /* already stopped */
    }
  }
  voices = [];
}

export function play(name: Sfx) {
  if (typeof window === "undefined" || !enabled()) return;
  const now = performance.now();
  // A burst of the same sound collapses into one.
  if (name === lastName && now - lastAt < 45) return;
  // Game fire is constant; it never cuts off a more important sound.
  if (name === "shoot" && now - lastAt < 90) return;
  lastAt = now;
  lastName = name;

  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
    stopAll();
    const t0 = ctx.currentTime + 0.005;
    for (const n of BANK[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = t0 + (n.at ?? 0);
      osc.type = n.type ?? "square";
      osc.frequency.setValueAtTime(n.f, start);
      if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, start + n.d);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(n.v ?? 0.05, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.d);
      osc.connect(gain).connect(master!);
      osc.start(start);
      osc.stop(start + n.d + 0.02);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
        voices = voices.filter((v) => v !== osc);
      };
      voices.push(osc);
    }
  } catch {
    /* audio is decoration: never let it break a click */
  }
}

/** Closes the audio device, e.g. when the page is being left. */
export function closeAudio() {
  stopAll();
  if (ctx) void ctx.close().catch(() => {});
  ctx = null;
  master = null;
}
