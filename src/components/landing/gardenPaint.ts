/**
 * The /book garden, painted once per size and mode onto an off-screen
 * canvas. Day is a warm spring morning; night is the same garden under a
 * moon, with stars and two lit stone lanterns.
 */

export const DAY = {
  sky: ["#aee0ff", "#bfe8ff", "#d0efff", "#dff5ff", "#ecfaff", "#f6fdff"],
  cloud: "#ffffff",
  cloudShade: "#d8efff",
  hillFar: "#b5e4bb",
  hillNear: "#8dd494",
  grass: "#74cd6e",
  grassLight: "#8fdc82",
  grassDark: "#57b35a",
  grassDeep: "#3f9a4e",
  water: "#7fd0ef",
  waterLight: "#c9f0ff",
  waterDark: "#56b4dc",
  stone: "#e9e2d4",
  stoneShade: "#bfb6a6",
  trunk: "#8a5a44",
  trunkLight: "#b07a5c",
  trunkDark: "#5e3a2e",
  blossom: ["#fff0f6", "#ffcfe1", "#f9a3c4", "#e2749f"],
  blossomEdge: "#b8517f",
  petal: ["#ffffff", "#ffd9e8", "#ffb3cf", "#f58fb6"],
  flower: ["#ffffff", "#ffe36e", "#ff9ec4"],
  lantern: "#bfb6a6",
  lanternDark: "#8c8374",
  glow: "#ffe9a8",
};

export type Palette = typeof DAY;

/** The same garden by moonlight: the pinks and greens dimmed and cooled. */
export const NIGHT: Palette = {
  sky: ["#15142e", "#1a1835", "#201d3d", "#272347", "#2f2a51", "#38315b"],
  cloud: "#4b456f",
  cloudShade: "#3b365f",
  hillFar: "#2a463f",
  hillNear: "#285541",
  grass: "#2c6443",
  grassLight: "#37744e",
  grassDark: "#225036",
  grassDeep: "#1a422d",
  water: "#2a4c78",
  waterLight: "#9fbfe6",
  waterDark: "#203d64",
  stone: "#a29fab",
  stoneShade: "#706d7b",
  trunk: "#56372f",
  trunkLight: "#71503f",
  trunkDark: "#382420",
  blossom: ["#f4dfea", "#dcaac5", "#bc7fa2", "#8f5378"],
  blossomEdge: "#6c365a",
  petal: ["#f7e9f1", "#ebc8da", "#d7a0bf", "#bc7fa2"],
  flower: ["#cfd6ff", "#ffe36e", "#d9a6c4"],
  lantern: "#8d8a98",
  lanternDark: "#5d5a69",
  glow: "#ffd66e",
};

// 4×4 ordered dither, so tone changes break up into a pattern, not a blur.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 0–1 value for a pixel, for ragged edges and speckle. */
export function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export type Layout = {
  W: number;
  H: number;
  horizon: number;
  treeX: number;
  treeBase: number;
  trunkH: number;
  R: number;
  canopyX: number;
  canopyY: number;
};

export function layoutFor(W: number, H: number, wide: boolean): Layout {
  // Wide screens: the tree stands in the left third, beside the menu column.
  // Narrow screens: it stands in the window above the first panel.
  const horizon = Math.round(H * (wide ? 0.66 : 0.4));
  const treeX = Math.round(W * (wide ? 0.21 : 0.5));
  const treeBase = horizon + Math.round(H * (wide ? 0.14 : 0.05));
  const R = Math.round(Math.min(wide ? W * 0.19 : W * 0.4, H * (wide ? 0.27 : 0.16)));
  const trunkH = Math.round(R * (wide ? 1.15 : 0.95));
  return { W, H, horizon, treeX, treeBase, trunkH, R, canopyX: treeX + Math.round(R * 0.05), canopyY: treeBase - trunkH - Math.round(R * 0.3) };
}

// Blossom clumps, in units of the canopy radius: x, y, radius.
const CLUMPS: [number, number, number][] = [
  [0, -0.12, 0.62],
  [-0.56, 0.04, 0.44],
  [0.56, 0, 0.46],
  [-0.26, -0.52, 0.42],
  [0.3, -0.5, 0.4],
  [-0.86, 0.3, 0.27],
  [0.88, 0.28, 0.28],
  [0, 0.24, 0.42],
  [-0.46, 0.42, 0.26],
  [0.48, 0.44, 0.26],
];

export function paintScene(ctx: CanvasRenderingContext2D, L: Layout, wide: boolean, C: Palette, night: boolean) {
  const { W, H, horizon } = L;
  const r = rng(20261014);
  const px = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // Sky, in flat bands.
  const band = Math.ceil(horizon / C.sky.length);
  C.sky.forEach((c, i) => px(0, i * band, W, band + 1, c));

  if (night) {
    // Stars, fixed by the seed, and a pixel moon.
    for (let i = 0; i < Math.round((W * horizon) / 260); i++) {
      const x = Math.floor(r() * W);
      const y = Math.floor(r() * (horizon - 12));
      px(x, y, 1, 1, i % 5 === 0 ? "#fff6c8" : "#c9c4ea");
    }
    const mx = Math.round(W * (wide ? 0.08 : 0.82));
    const my = Math.round(horizon * (wide ? 0.32 : 0.16));
    const mr = Math.max(5, Math.round(Math.min(W, H) * 0.03));
    for (let y = -mr; y <= mr; y++)
      for (let x = -mr; x <= mr; x++) {
        const d = x * x + y * y;
        if (d <= mr * mr) px(mx + x, my + y, 1, 1, (x + mr * 0.35) ** 2 + (y - mr * 0.2) ** 2 < mr * mr * 0.55 ? "#fff6d6" : "#e6dcb8");
        else if (d <= (mr + 2) * (mr + 2) && hash(x, y) > 0.55) px(mx + x, my + y, 1, 1, "#3d3766");
      }
  } else {
    // A warm morning sun, low in the corner.
    const sx = Math.round(W * (wide ? 0.06 : 0.86));
    const sy = Math.round(horizon * (wide ? 0.2 : 0.12));
    const sr = Math.max(5, Math.round(Math.min(W, H) * 0.03));
    for (let y = -sr - 3; y <= sr + 3; y++)
      for (let x = -sr - 3; x <= sr + 3; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (d <= sr) px(sx + x, sy + y, 1, 1, d < sr * 0.6 ? "#fffbe0" : "#fff1a8");
        else if (d <= sr + 3 && BAYER[((sx + x) & 3) + (((sy + y) & 3) << 2)] / 16 > 0.6) px(sx + x, sy + y, 1, 1, "#ffeaa0");
      }
  }

  // Two rows of hills behind the lawn.
  for (let x = 0; x < W; x++) {
    const far = horizon - 9 - Math.round(Math.sin(x * 0.045 + 1.3) * 5 + Math.sin(x * 0.011) * 6);
    px(x, far, 1, horizon - far, C.hillFar);
    const near = horizon - 3 - Math.round(Math.sin(x * 0.07 + 4) * 3 + Math.sin(x * 0.019 + 2) * 4);
    px(x, near, 1, horizon - near, C.hillNear);
  }

  // Lawn: lighter near the horizon, mown stripes, tufts and a few flowers.
  px(0, horizon, W, H - horizon, C.grass);
  for (let y = horizon; y < H; y++) {
    const depth = (y - horizon) / Math.max(1, H - horizon);
    for (let x = 0; x < W; x++) {
      const d = BAYER[(x & 3) + ((y & 3) << 2)] / 16;
      if (depth < 0.16 && d > depth * 6) px(x, y, 1, 1, C.grassLight);
      else if (((x + y * 2) >> 4) % 2 === 0 && d > 0.8) px(x, y, 1, 1, C.grassLight);
    }
  }
  const tufts = Math.round((W * (H - horizon)) / 90);
  for (let i = 0; i < tufts; i++) {
    const x = Math.floor(r() * W);
    const y = horizon + 2 + Math.floor(r() * (H - horizon - 3));
    px(x, y, 1, 2, C.grassDark);
    px(x + 1, y + 1, 1, 1, C.grassDeep);
  }
  const flowers = Math.round(W / 9);
  for (let i = 0; i < flowers; i++) {
    const x = Math.floor(r() * W);
    const y = horizon + 5 + Math.floor(r() * (H - horizon - 8));
    px(x, y, 1, 1, C.flower[i % 3]);
    px(x, y + 1, 1, 1, C.grassDeep);
  }

  // A pond, on wide screens only: there is no room for one on a phone.
  if (wide) {
    const cx = Math.round(W * 0.33);
    const cy = H - Math.round((H - horizon) * 0.28);
    const rx = Math.round(W * 0.075);
    const ry = Math.round((H - horizon) * 0.13);
    for (let y = -ry - 1; y <= ry + 1; y++) {
      for (let x = -rx - 1; x <= rx + 1; x++) {
        const e = (x * x) / (rx * rx) + (y * y) / (ry * ry);
        if (e <= 1) px(cx + x, cy + y, 1, 1, y < -ry * 0.45 ? C.waterDark : C.water);
        else if (e <= 1.22) px(cx + x, cy + y, 1, 1, C.grassDeep);
      }
    }
    px(cx - rx * 0.5, cy - 1, rx * 0.5, 1, C.waterLight);
    px(cx + rx * 0.1, cy + ry * 0.4, rx * 0.4, 1, C.waterLight);
    px(cx - rx * 0.2, cy + ry * 0.1, 2, 1, C.cloud);
  }

  // Stepping stones up to the tree.
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const y = H - 6 - (H - L.treeBase - 12) * t;
    const x = L.treeX + Math.sin(t * 3) * 10 + (wide ? 26 : 16) * (1 - t);
    const w = Math.round(9 - t * 4);
    px(x, y, w, 3, C.stone);
    px(x, y + 2, w, 1, C.stoneShade);
  }

  // Two stone lanterns by the path. Lit after dark (the glow is drawn live).
  for (const lx of lanterns(L, wide)) {
    const ly = lx.y;
    px(lx.x - 2, ly - 1, 5, 1, C.lanternDark);
    px(lx.x - 1, ly - 6, 3, 5, C.lantern);
    px(lx.x - 3, ly - 8, 7, 2, C.lanternDark);
    px(lx.x - 2, ly - 9, 5, 1, C.lantern);
    px(lx.x, ly - 5, 1, 2, night ? C.glow : C.lanternDark);
  }

  // The tree. Trunk first, leaning a little, flaring into roots.
  const k = L.R / 60;
  const topX = (t: number) => L.treeX + Math.sin(t * 2.1) * 4 * k;
  for (let i = 0; i <= L.trunkH; i++) {
    const t = i / L.trunkH;
    const y = L.treeBase - i;
    const w = Math.max(3, Math.round((15 - t * 7) * k + (i < 4 ? (4 - i) * 2 * k : 0)));
    const x = Math.round(topX(t) - w / 2);
    px(x, y, w, 1, C.trunk);
    px(x, y, Math.max(1, Math.round(w * 0.3)), 1, C.trunkLight);
    px(x + w - Math.max(1, Math.round(w * 0.28)), y, Math.max(1, Math.round(w * 0.28)), 1, C.trunkDark);
    if (hash(x, y) > 0.86) px(x + Math.round(w * 0.5), y, 1, 1, C.trunkDark);
  }
  // Three boughs reaching into the blossom.
  const crownX = topX(1);
  const crownY = L.treeBase - L.trunkH;
  for (const [bx, by] of [[-0.55, 0.05], [0.55, 0], [0, -0.3]] as const) {
    const ex = L.canopyX + bx * L.R;
    const ey = L.canopyY + by * L.R;
    const steps = Math.ceil(Math.hypot(ex - crownX, ey - crownY));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const w = Math.max(2, Math.round((7 - t * 4) * k));
      px(crownX + (ex - crownX) * t - w / 2, crownY + (ey - crownY) * t, w, 1, t > 0.5 ? C.trunkDark : C.trunk);
    }
  }

  // The blossom: overlapping clumps, lit from the upper left, dithered
  // between four pinks, with a darker rim so it reads as one sprite.
  const R = L.R;
  const x0 = L.canopyX - Math.ceil(R * 1.25);
  const y0 = L.canopyY - Math.ceil(R * 1.05);
  const bw = Math.ceil(R * 2.5);
  const bh = Math.ceil(R * 1.9);
  const shade = new Float32Array(bw * bh).fill(-9);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const wx = x0 + x;
      const wy = y0 + y;
      let best = -9;
      for (const [cx, cy, cr] of CLUMPS) {
        const rr = cr * R * (0.93 + hash(wx >> 1, wy >> 1) * 0.14);
        const dx = wx - (L.canopyX + cx * R);
        const dy = wy - (L.canopyY + cy * R);
        if (dx * dx + dy * dy > rr * rr) continue;
        best = Math.max(best, (-dx * 0.5 - dy * 0.9) / rr);
      }
      shade[x + y * bw] = best;
    }
  }
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < bw && y < bh && shade[x + y * bw] > -8;
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const s = shade[x + y * bw];
      if (s < -8) continue;
      const wx = x0 + x;
      const wy = y0 + y;
      if (!inside(x, y + 1) || !inside(x + 1, y)) {
        px(wx, wy, 1, 1, C.blossomEdge);
        continue;
      }
      const v = s + (BAYER[(wx & 3) + ((wy & 3) << 2)] / 16 - 0.5) * 0.34 + (hash(wx, wy) - 0.5) * 0.12;
      px(wx, wy, 1, 1, v > 0.5 ? C.blossom[0] : v > 0.08 ? C.blossom[1] : v > -0.4 ? C.blossom[2] : C.blossom[3]);
    }
  }

  // Petals already on the lawn under the tree.
  const fallen = Math.round(R * 2.2);
  for (let i = 0; i < fallen; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const x = L.treeX + Math.cos(a) * d * R * 1.25;
    const y = L.treeBase + 3 + Math.abs(Math.sin(a)) * d * Math.min(R * 0.5, H - L.treeBase - 5);
    if (y < H - 1) px(x, y, r() > 0.7 ? 2 : 1, 1, C.petal[1 + (i % 3)]);
  }
}


/** Where the two lanterns stand, shared by the painter and the live glow. */
export function lanterns(L: Layout, wide: boolean) {
  const y = Math.min(L.H - 3, L.treeBase + Math.round((L.H - L.treeBase) * 0.3));
  return [
    { x: Math.round(L.treeX - L.R * (wide ? 0.75 : 0.8)), y },
    { x: Math.round(L.treeX + L.R * (wide ? 0.85 : 0.8)), y: Math.min(L.H - 3, y + 3) },
  ];
}
