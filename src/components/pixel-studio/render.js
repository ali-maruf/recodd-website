// Pixel-art drawing. Everything is drawn in code with filled rectangles on a
// 160 x 120 canvas, so there are no image files to load. The canvas is scaled
// up by CSS with crisp (nearest-neighbour) pixels.

export const C = {
  void: '#0a0a0a',
  carbon: '#161616',
  wall: '#1c1c1c',
  wallLine: '#262626',
  floorA: '#121212',
  floorB: '#191919',
  paper: '#fafafa',
  g1: '#2b2b2b',
  g2: '#3d3d3d',
  g3: '#6b6b6b',
  g4: '#a8a8a8',
  red: '#ff1a1a',
  yellow: '#ffe800',
};

export const SPRITE_W = 12;
export const SPRITE_H = 18;

// Character template, 12 x 18. Letters map to colours:
// h hair, s skin, e eye, m mouth, b shirt, d shirt shade, p pants, f shoes, c cap
const BODY = [
  '............',
  '............',
  '...hhhhhh...',
  '..hhhhhhhh..',
  '..hssssssh..',
  '..ssessess..',
  '..ssssssss..',
  '...ssmmss...',
  '....ssss....',
  '...bbbbbb...',
  '..dbbbbbbd..',
  '..dbbbbbbd..',
  '..sbbbbbbs..',
  '...bbbbbb...',
  '...pppppp...',
];
const LEGS = {
  stand: ['...pp..pp...', '...pp..pp...', '..fff..fff..'],
  walk1: ['...pp..pp...', '..pp...pp...', '.fff...fff..'],
  walk2: ['...pp..pp...', '...pp...pp..', '..fff...fff.'],
};
// Hair styles replace or add to the top rows of the template.
const HAIR = {
  short: {},
  bun: { 0: '.....hh.....', 1: '....hhhh....' },
  cap: { 1: '...cccccc...', 2: '..cccccccc..', 3: '.ccccccccc..' },
  long: { 4: '.hhsssssshh.', 5: '.hssessessh.', 6: '.hssssssssh.', 7: '.hhssmmsshh.', 8: '.hh.ssss.hh.', 9: '.h.bbbbbb.h.' },
};

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift) => Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * amount)));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

function characterRows(look, legs) {
  const rows = [...BODY, ...LEGS[legs]];
  const style = HAIR[look.style] || HAIR.short;
  for (const [index, row] of Object.entries(style)) rows[Number(index)] = row;
  return rows;
}

function drawRows(ctx, rows, palette) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const colour = palette[row[x]];
      if (colour) {
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

export function buildCharacterFrames(look, makeCanvas) {
  const base = {
    h: look.hair,
    s: look.skin,
    e: C.void,
    b: look.shirt,
    d: shade(look.shirt, 0.72),
    p: look.pants,
    f: C.paper,
    c: look.cap || look.hair,
  };
  const frames = {};
  for (const [name, legs, mouth] of [
    ['stand', 'stand', shade(look.skin, 0.72)],
    ['talk', 'stand', '#3a0d0d'],
    ['walk1', 'walk1', shade(look.skin, 0.72)],
    ['walk2', 'walk2', shade(look.skin, 0.72)],
  ]) {
    const canvas = makeCanvas(SPRITE_W, SPRITE_H);
    drawRows(canvas.getContext('2d'), characterRows(look, legs), { ...base, m: mouth });
    frames[name] = canvas;
  }
  return frames;
}

export function painter(ctx) {
  return (colour, x, y, w = 1, h = 1) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  };
}

// The room itself and everything fixed to the back wall.
function drawBackground(ctx, scene) {
  const R = painter(ctx);
  const { width: W, height: H } = scene;

  // Back wall, with the white rule the Recodd site uses as its divider.
  R(C.wall, 0, 0, W, 35);
  for (let x = 0; x < W; x += 16) R(C.wallLine, x, 0, 1, 34);
  R(C.paper, 0, 34, W, 1);
  R(C.g1, 0, 35, W, 1);

  // Floor tiles.
  for (let ty = 36, row = 0; ty < H; ty += 12, row += 1) {
    for (let tx = 0, col = 0; tx < W; tx += 16, col += 1) R((row + col) % 2 ? C.floorA : C.floorB, tx, ty, 16, 12);
  }

  // Rug under the huddle table, with a dashed yellow edge.
  R(C.carbon, 54, 78, 52, 34);
  for (let x = 54; x < 106; x += 2) {
    R(C.yellow, x, 78);
    R(C.yellow, x, 111);
  }
  for (let y = 78; y < 112; y += 2) {
    R(C.yellow, 54, y);
    R(C.yellow, 105, y);
  }

  // Web desk: one monitor showing a page wireframe.
  R(C.paper, 13, 11, 26, 18);
  R(C.void, 14, 12, 24, 16);
  R(C.yellow, 15, 13, 22, 2);
  R(C.g2, 15, 16, 10, 7);
  R(C.g3, 26, 16, 11, 1);
  R(C.g3, 26, 18, 8, 1);
  R(C.red, 26, 21, 6, 2);
  R(C.g2, 15, 24, 6, 3);
  R(C.g2, 22, 24, 7, 3);
  R(C.g2, 30, 24, 7, 3);
  R(C.g3, 24, 29, 4, 2);
  R(C.g4, 18, 30, 12, 1);
  R(C.red, 34, 29, 2, 2);
  R(C.paper, 5, 31, 42, 2);
  R(C.g1, 6, 33, 40, 8);
  R(C.g2, 6, 33, 40, 1);
  R(C.g2, 35, 36, 9, 3);
  R(C.paper, 39, 37, 2, 1);
  R(C.g1, 6, 41, 2, 2);
  R(C.g1, 44, 41, 2, 2);

  // Wall clock.
  R(C.paper, 46, 9, 7, 7);
  R(C.carbon, 47, 10, 5, 5);
  R(C.paper, 49, 11, 1, 2);
  R(C.paper, 49, 12, 2, 1);

  // Design wall: a pinboard of swatches and sketches.
  R(C.paper, 57, 5, 46, 24);
  R(C.carbon, 58, 6, 44, 22);
  R(C.yellow, 61, 9, 7, 7);
  R(C.red, 70, 9, 7, 7);
  R(C.paper, 79, 9, 7, 7);
  R(C.g3, 88, 9, 11, 7);
  R(C.carbon, 89, 11, 9, 1);
  R(C.carbon, 89, 13, 6, 1);
  R(C.g2, 61, 19, 16, 6);
  R(C.g4, 62, 20, 14, 1);
  R(C.g4, 62, 22, 6, 2);
  R(C.g4, 70, 22, 6, 1);
  R(C.paper, 80, 19, 4, 6);
  R(C.g4, 85, 19, 4, 6);
  R(C.yellow, 90, 19, 4, 6);
  R(C.red, 95, 19, 4, 6);
  R(C.red, 64, 8);
  R(C.g4, 73, 8);
  R(C.red, 82, 8);

  // "On air" light housing; the lamp itself is drawn each frame.
  R(C.g2, 105, 8, 6, 6);
  R(C.void, 106, 9, 4, 4);

  // Edit bay: a preview monitor and a timeline monitor.
  R(C.paper, 115, 11, 18, 18);
  R(C.void, 116, 12, 16, 16);
  R(C.g2, 117, 13, 14, 9);
  R(C.paper, 122, 15, 1, 5);
  R(C.paper, 123, 16, 1, 3);
  R(C.paper, 124, 17, 1, 1);
  R(C.g3, 117, 24, 14, 1);
  R(C.red, 117, 24, 5, 1);
  R(C.paper, 135, 11, 18, 18);
  R(C.void, 136, 12, 16, 16);
  R(C.red, 137, 14, 6, 2);
  R(C.g3, 144, 14, 7, 2);
  R(C.yellow, 139, 17, 9, 2);
  R(C.g3, 137, 20, 4, 2);
  R(C.paper, 142, 20, 8, 2);
  R(C.g2, 137, 23, 14, 2);
  R(C.paper, 145, 13, 1, 13);
  R(C.g3, 122, 29, 4, 2);
  R(C.g3, 142, 29, 4, 2);
  R(C.paper, 111, 31, 46, 2);
  R(C.g1, 112, 33, 44, 8);
  R(C.g2, 112, 33, 44, 1);
  R(C.g4, 119, 30, 10, 1);
  R(C.g1, 112, 41, 2, 2);
  R(C.g1, 154, 41, 2, 2);
}

// Free-standing furniture. Each prop has a base line (baseY) so characters can
// walk in front of it or behind it.
const PROPS = [
  {
    id: 'plant',
    x: 0,
    y: 44,
    w: 11,
    h: 19,
    baseY: 62,
    draw(R) {
      R(C.g3, 4, 4, 3, 9);
      R(C.g4, 1, 6, 3, 2);
      R(C.g4, 7, 5, 3, 2);
      R(C.g3, 2, 2, 2, 3);
      R(C.g3, 7, 1, 2, 4);
      R(C.g4, 2, 12, 7, 1);
      R(C.paper, 3, 13, 5, 5);
    },
  },
  {
    id: 'tripod',
    x: 144,
    y: 43,
    w: 14,
    h: 22,
    baseY: 64,
    draw(R) {
      R(C.paper, 3, 1, 8, 5);
      R(C.void, 5, 2, 3, 3);
      R(C.g3, 6, 3, 1, 1);
      R(C.red, 10, 1, 1, 1);
      R(C.g3, 6, 6, 2, 2);
      for (let i = 0; i < 13; i += 1) {
        R(C.g3, 7, 8 + i);
        R(C.g3, 6 - Math.round(i / 3), 8 + i);
        R(C.g3, 7 + Math.round(i / 3), 8 + i);
      }
    },
  },
  {
    id: 'planner',
    x: 5,
    y: 57,
    w: 29,
    h: 33,
    baseY: 90,
    draw(R) {
      R(C.g4, 0, 0, 28, 24);
      R(C.paper, 1, 1, 26, 22);
      R(C.g4, 1, 5, 26, 1);
      R(C.g4, 9, 1, 1, 22);
      R(C.g4, 18, 1, 1, 22);
      R(C.g3, 3, 3, 4, 1);
      R(C.g3, 12, 3, 4, 1);
      R(C.g3, 21, 3, 4, 1);
      R(C.yellow, 3, 7, 4, 3);
      R(C.red, 3, 12, 4, 3);
      R(C.yellow, 12, 7, 4, 3);
      R(C.g3, 12, 12, 4, 3);
      R(C.yellow, 12, 17, 4, 3);
      R(C.red, 21, 7, 4, 3);
      R(C.g3, 21, 12, 4, 3);
      R(C.g3, 3, 24, 1, 8);
      R(C.g3, 25, 24, 1, 8);
      R(C.g3, 1, 32, 5, 1);
      R(C.g3, 23, 32, 5, 1);
    },
  },
  {
    id: 'table',
    x: 69,
    y: 82,
    w: 22,
    h: 14,
    baseY: 96,
    draw(R) {
      R(C.paper, 0, 1, 22, 7);
      R(C.g4, 0, 7, 22, 1);
      R(C.g1, 1, 8, 20, 3);
      R(C.g1, 1, 11, 2, 3);
      R(C.g1, 19, 11, 2, 3);
      R(C.g2, 4, 2, 6, 4);
      R(C.g3, 5, 3, 4, 2);
      R(C.yellow, 12, 4, 3, 2);
      R(C.red, 16, 2, 2, 2);
    },
  },
  {
    id: 'counter',
    x: 137,
    y: 70,
    w: 23,
    h: 46,
    baseY: 116,
    draw(R) {
      R(C.g2, 5, 0, 11, 14);
      R(C.g1, 6, 1, 9, 5);
      R(C.red, 13, 2, 1, 1);
      R(C.void, 8, 8, 5, 5);
      R(C.paper, 9, 11, 3, 2);
      R(C.paper, 0, 14, 23, 2);
      R(C.g1, 1, 16, 22, 28);
      R(C.g2, 1, 16, 22, 1);
      R(C.g2, 11, 18, 1, 24);
      R(C.paper, 9, 28, 1, 2);
      R(C.paper, 13, 28, 1, 2);
      R(C.void, 1, 44, 22, 2);
    },
  },
];

export function createRenderer(canvas, { scene, cast, makeCanvas }) {
  const ctx = canvas.getContext('2d');
  canvas.width = scene.width;
  canvas.height = scene.height;
  ctx.imageSmoothingEnabled = false;

  const background = makeCanvas(scene.width, scene.height);
  drawBackground(background.getContext('2d'), scene);

  const props = PROPS.map((prop) => {
    const image = makeCanvas(prop.w, prop.h);
    prop.draw(painter(image.getContext('2d')));
    return { baseY: prop.baseY, x: prop.x, y: prop.y, image };
  });

  const frames = new Map(cast.map((member) => [member.id, buildCharacterFrames(member.look, makeCanvas)]));

  const R = painter(ctx);
  const PHASE_ORDER = ['brief', 'write', 'design', 'build', 'live'];

  // Small, cheap reactions drawn over the room each frame: screens that work
  // while someone sits at them, and whatever a visitor has just poked.
  function drawReactions(chars, t, animate, phase, pokes) {
    const busy = new Set(chars.filter((c) => c.state !== 'walking').map((c) => c.area));
    const poked = (id) => {
      const p = pokes && pokes.get(id);
      return p && t < p.until ? (t - p.at) / (p.until - p.at) : -1;
    };
    const step = phase ? PHASE_ORDER.indexOf(phase) : -1;
    const tick = (ms) => (animate ? Math.floor(t / ms) : 0);

    // Web desk monitor: lines of code type in while someone works there.
    if (busy.has('web')) {
      const n = tick(260) % 6;
      for (let i = 0; i <= n; i += 1) R(i % 2 ? C.g4 : C.yellow, 26, 16 + i * 1, 3 + ((i * 5) % 8), 1);
      if (tick(400) % 2 === 0) R(C.paper, 30 + ((n * 5) % 8), 16 + n, 1, 1);
    }
    // During the build, a progress bar fills along the bottom of that screen.
    if (step >= 3) {
      const full = step >= 4 ? 22 : Math.min(22, 4 + (tick(180) % 19));
      R(C.g1, 15, 26, 22, 1);
      R(step >= 4 ? C.yellow : C.red, 15, 26, full, 1);
    }
    // Design wall: the swatch being worked on cycles through the palette.
    if (busy.has('design') || step === 2) {
      const swatch = [C.yellow, C.red, C.paper, C.g3][tick(520) % 4];
      R(swatch, 88, 9, 11, 7);
    }
    // Edit bay: the playhead runs along the timeline.
    if (busy.has('edit')) R(C.yellow, 117 + (tick(140) % 14), 23, 1, 3);
    // Coffee corner: steam rises from the machine.
    if (busy.has('coffee') || poked('coffee') >= 0) {
      const s = tick(200) % 4;
      R(C.g4, 146, 74 - s, 1, 1);
      R(C.g3, 147, 72 - ((s + 2) % 4), 1, 1);
    }
    // The brief: a card pinned to the planning board, ticked off at the end.
    if (step >= 0) {
      R(step >= 4 ? C.yellow : C.paper, 26, 75, 6, 5);
      R(C.g3, 27, 77, 4, 1);
      R(C.red, 28, 75, 2, 1);
      if (step >= 4) R(C.void, 27, 78, 3, 1);
    }

    // Pokes.
    const lamp = poked('lamp');
    if (lamp >= 0) R(Math.floor(lamp * 8) % 2 ? C.yellow : C.red, 106, 9, 4, 4);
    const clock = poked('clock');
    if (clock >= 0) {
      const a = Math.floor(clock * 8) % 4;
      R(C.carbon, 47, 10, 5, 5);
      R(C.paper, [49, 50, 49, 48][a], [10, 12, 13, 12][a], 1, 2);
      R(C.paper, 49, 12, 1, 1);
    }
    const screen = poked('monitor');
    if (screen >= 0) {
      for (let i = 0; i < 4; i += 1) R([C.red, C.yellow, C.paper, C.g3][(i + Math.floor(screen * 10)) % 4], 14, 12 + i * 4, 24, 2);
    }
    const wall = poked('wall');
    if (wall >= 0) {
      const k = Math.floor(wall * 6);
      const cols = [C.yellow, C.red, C.paper];
      for (let i = 0; i < 3; i += 1) R(cols[(i + k) % 3], 61 + i * 9, 9, 7, 7);
    }
    const edit = poked('edit');
    if (edit >= 0) R(C.red, 117, 13, Math.round(14 * edit), 9);
    const plant = poked('plant');
    if (plant >= 0) {
      const sway = Math.floor(plant * 8) % 2 ? 1 : -1;
      R(C.g4, 1 + sway, 50, 3, 2);
      R(C.g4, 7 + sway, 49, 3, 2);
      R(C.g3, 4 + sway, 45, 2, 2);
    }
    const tripod = poked('tripod');
    if (tripod >= 0 && tripod < 0.25) {
      R(C.paper, 147, 43, 9, 7);
      R(C.yellow, 149, 45, 5, 3);
    }
    const planner = poked('planner');
    if (planner >= 0) R(C.yellow, 12, 17 + 57, 4, 3);
  }

  // chars: [{ id, x, y, state, speaking }]. animate=false draws a still frame.
  function draw(chars, timeMs, { animate = true, phase = null, pokes = null } = {}) {
    ctx.drawImage(background, 0, 0);

    const lampOn = !animate || Math.floor(timeMs / 700) % 2 === 0;
    ctx.fillStyle = lampOn ? C.red : '#5a0d0d';
    ctx.fillRect(107, 10, 2, 2);

    const step = Math.floor(timeMs / 170) % 2;
    const mouth = Math.floor(timeMs / 220) % 2;
    const items = props.map((p) => ({ baseY: p.baseY, prop: p }));
    for (const c of chars) items.push({ baseY: c.y, char: c });
    items.sort((a, b) => a.baseY - b.baseY);

    for (const item of items) {
      if (item.prop) {
        ctx.drawImage(item.prop.image, item.prop.x, item.prop.y);
        continue;
      }
      const c = item.char;
      const set = frames.get(c.id);
      if (!set) continue;
      const x = Math.round(c.x);
      const y = Math.round(c.y);
      const walking = c.state === 'walking' && animate;
      let frame = set.stand;
      if (walking) frame = step ? set.walk1 : set.walk2;
      else if (c.speaking && animate && mouth) frame = set.talk;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(x - 4, y - 1, 8, 2);
      // A poked character hops once (twice the height of a walking bob).
      const p = pokes && pokes.get(c.id);
      const hop = animate && p && timeMs < p.at + 360 ? -2 : 0;
      ctx.drawImage(frame, x - SPRITE_W / 2, y - SPRITE_H + (walking && step ? -1 : 0) + hop);
    }
    // Drawn last: some reactions sit on furniture that is drawn with the cast.
    drawReactions(chars, timeMs, animate, phase, pokes);
  }

  return { draw, spriteHeight: SPRITE_H };
}
