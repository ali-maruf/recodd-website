// THE STUDIO WALK — five workstations in a row, seen from the side, and one
// courier who carries a sample job from the first to the last.
//
// Everything on screen is worked out from a single number, progress (0 to 1),
// which the page takes from the scroll position. Stop scrolling and the scene
// holds; scroll back and it plays backwards. Only small ambient details (the
// clock, a blinking cursor) follow real time.
//
// Drawn in code with filled rectangles, in the same palette and sprites as the
// pixel studio (components/pixel-studio), so there are no image files.

import { C, SPRITE_W, SPRITE_H, buildCharacterFrames, painter } from '../pixel-studio/render.js';
import { CAST } from '../pixel-studio/config.js';
import { createTextLayer, textWidth } from './font.js';

// Words are queued here while a frame is drawn and set in a real typeface
// once the pixel art is scaled up (see font.js). R is unused; the signature
// matches the pixel painter calls around it.
const textLayer = createTextLayer();
const drawText = (R, text, x, y, colour, max) => textLayer.add(text, x, y, colour, max);

export const ROOM_W = 128;
export const SCENE_H = 96;
export const STAGES = ['brief', 'words', 'design', 'build', 'live'];
export const WORLD_W = ROOM_W * STAGES.length;

const SIGNS = ['01 BRIEF', '02 WORDS', '03 DESIGN', '04 BUILD', '05 LIVE'];
const WALL_BOTTOM = 72;
const STAFF_FEET = 84; // behind the desk: the desk hides them from the chest down
const COURIER_FEET = 92;
const SPOT = 62; // where the courier stands in each room, from the room's left edge
const DESK = { x: 68, w: 48, top: 76 };
const STAFF_X = 94;
// Share of each stage spent walking in from the previous room.
const WALK_SHARE = 0.3;

// The courier is new to the cast and as fictional as the rest.
const COURIER = {
  id: 'run',
  look: { hair: '#2b2b2b', skin: '#f1c9a5', shirt: '#fafafa', pants: '#3a3a42', style: 'cap', cap: '#ff1a1a' },
};
// Who staffs each room. Live has nobody at a desk: it is the finished site.
const STAFF = ['dot', 'reel', 'hue', 'byte', null];

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, t) => a + (b - a) * t;
// Progress through a window [a, b] of a stage, 0 before it and 1 after it.
const span = (w, a, b) => clamp01((w - a) / (b - a));

/**
 * Where the story is at a given progress: which stage, how far the courier
 * has walked into it (walk) and how far the work in it has got (work).
 */
export function storyAt(progress) {
  const scaled = clamp01(progress) * STAGES.length;
  const stage = Math.min(STAGES.length - 1, Math.floor(scaled));
  const local = scaled - stage;
  const walk = clamp01(local / WALK_SHARE);
  const work = clamp01((local - WALK_SHARE) / (1 - WALK_SHARE));
  return { stage, walk, work };
}

/** How far the work in a given room has got, 0 to 1. */
function roomWork(story, room) {
  if (room < story.stage) return 1;
  if (room > story.stage) return 0;
  return story.work;
}

function courierX(story) {
  const to = story.stage * ROOM_W + SPOT;
  const from = story.stage === 0 ? 8 : (story.stage - 1) * ROOM_W + SPOT;
  return lerp(from, to, ease(story.walk));
}

/** The centre of the camera: the middle of the room the courier is heading to. */
export function cameraCentre(progress) {
  const story = storyAt(progress);
  const to = story.stage * ROOM_W + ROOM_W / 2;
  const from = story.stage === 0 ? to : to - ROOM_W;
  return lerp(from, to, ease(story.walk));
}

// ---------------------------------------------------------------- small props

function folder(R, x, y) {
  R('#c9b700', x, y, 3, 1);
  R(C.yellow, x, y + 1, 7, 5);
  R(C.paper, x + 1, y + 2, 4, 1);
  R('#c9b700', x, y + 5, 7, 1);
}

function sheet(R, x, y) {
  R(C.paper, x, y, 6, 7);
  R(C.g3, x + 1, y + 1, 4, 1);
  R(C.g4, x + 1, y + 3, 3, 1);
  R(C.red, x + 1, y + 5, 3, 1);
}

// The design, printed: a page with the yellow headline block.
function card(R, x, y) {
  R(C.paper, x, y, 6, 7);
  R(C.yellow, x + 1, y + 1, 4, 2);
  R(C.g3, x + 1, y + 4, 2, 2);
  R(C.red, x + 4, y + 5, 1, 1);
}

// The built site, on a phone.
function phone(R, x, y) {
  R(C.g4, x, y, 5, 8);
  R(C.void, x + 1, y + 1, 3, 6);
  R(C.yellow, x + 1, y + 2, 3, 1);
  R(C.red, x + 1, y + 5, 2, 1);
}

const ITEMS = { folder: [folder, 6], sheet: [sheet, 7], card: [card, 7], phone: [phone, 8] };
const drawItem = (R, name, x, y) => ITEMS[name][0](R, Math.round(x), Math.round(y));

// ------------------------------------------------------------- the still room

function drawRoomShell(R, room) {
  const x0 = room * ROOM_W;

  // Back wall, panel lines, and the white rule the site uses as its divider.
  R(C.wall, x0, 0, ROOM_W, WALL_BOTTOM);
  for (let x = x0 + 8; x < x0 + ROOM_W; x += 16) R(C.wallLine, x, 5, 1, WALL_BOTTOM - 5);
  R(C.paper, x0, WALL_BOTTOM, ROOM_W, 1);
  R(C.g1, x0, WALL_BOTTOM + 1, ROOM_W, 1);

  // Floor tiles.
  for (let ty = WALL_BOTTOM + 2, row = 0; ty < SCENE_H; ty += 6, row += 1) {
    for (let tx = x0, col = 0; tx < x0 + ROOM_W; tx += 16, col += 1) R((row + col) % 2 ? C.floorA : C.floorB, tx, ty, 16, 6);
  }

  // Ceiling beam.
  R(C.g1, x0, 0, ROOM_W, 4);
  R(C.g2, x0, 4, ROOM_W, 1);

  // Pendant lamp over the desk; its light is drawn each frame.
  const lx = x0 + STAFF_X;
  R(C.g3, lx, 5, 1, 12);
  R(C.g2, lx - 4, 17, 9, 3);
  R(C.g3, lx - 4, 17, 9, 1);
}

function drawPillar(R, x) {
  R(C.g1, x - 2, 0, 4, WALL_BOTTOM + 2);
  R(C.g2, x - 2, 0, 1, WALL_BOTTOM + 2);
  R(C.void, x + 1, 0, 1, WALL_BOTTOM + 2);
  R(C.g2, x - 3, WALL_BOTTOM - 2, 6, 4);
}

function drawDesk(R, room) {
  const x0 = room * ROOM_W + DESK.x;
  R(C.paper, x0, DESK.top, DESK.w, 2);
  R(C.g1, x0 + 1, DESK.top + 2, DESK.w - 2, 9);
  R(C.g2, x0 + 1, DESK.top + 2, DESK.w - 2, 1);
  // A drawer unit on the right.
  R(C.g2, x0 + DESK.w - 13, DESK.top + 4, 10, 3);
  R(C.g2, x0 + DESK.w - 13, DESK.top + 8, 10, 2);
  R(C.paper, x0 + DESK.w - 9, DESK.top + 5, 2, 1);
  R(C.g1, x0 + 1, DESK.top + 11, 2, 3);
  R(C.g1, x0 + DESK.w - 3, DESK.top + 11, 2, 3);
}

// A wall board (Brief) or screen (Words and on): its frame only.
const BOARD = { x: 8, y: 20, w: 50, h: 42 };
// The big screen in Live, in world pixels (its inside, without the frame).
export const LIVE_SCREEN = { x: ROOM_W * 4 + 13, y: 19, w: 70, h: 44 };
const PLINTH = { x: ROOM_W * 4 + 92, top: 80 };

function drawBoardFrame(R, room, kind) {
  const x0 = room * ROOM_W + BOARD.x;
  if (kind === 'white') {
    R(C.g4, x0, BOARD.y, BOARD.w, BOARD.h);
    R(C.paper, x0 + 1, BOARD.y + 1, BOARD.w - 2, BOARD.h - 2);
    R(C.g3, x0 + 2, BOARD.y + BOARD.h, BOARD.w - 4, 1);
  } else {
    R(C.paper, x0, BOARD.y, BOARD.w, BOARD.h);
    R(C.void, x0 + 1, BOARD.y + 1, BOARD.w - 2, BOARD.h - 2);
    R(C.g3, x0 + BOARD.w / 2 - 2, BOARD.y + BOARD.h, 4, 2);
  }
}

function drawPlant(R, x, base) {
  R(C.g3, x + 3, base - 14, 2, 8);
  R(C.g4, x, base - 12, 3, 2);
  R(C.g4, x + 5, base - 13, 3, 2);
  R(C.g3, x + 1, base - 16, 2, 3);
  R(C.g3, x + 5, base - 17, 2, 4);
  R(C.g4, x + 1, base - 6, 7, 1);
  R(C.paper, x + 2, base - 5, 5, 5);
}

function drawBackground(ctx) {
  const R = painter(ctx);
  for (let room = 0; room < STAGES.length; room += 1) drawRoomShell(R, room);

  // Brief: whiteboard, wall clock face.
  drawBoardFrame(R, 0, 'white');
  R(C.paper, 104, 28, 9, 9);
  R(C.carbon, 105, 29, 7, 7);

  // Words: screen, and a bookshelf.
  drawBoardFrame(R, 1, 'screen');
  const shelf = ROOM_W + 96;
  R(C.g2, shelf, 26, 26, 1);
  R(C.g2, shelf, 38, 26, 1);
  [C.red, C.g4, C.yellow, C.g3, C.paper, C.g4].forEach((c, i) => R(c, shelf + 2 + i * 4, 20 + (i % 2), 3, 6 - (i % 2)));
  [C.g3, C.yellow, C.g4, C.red, C.g3].forEach((c, i) => R(c, shelf + 3 + i * 4, 32 + ((i + 1) % 2), 3, 6 - ((i + 1) % 2)));

  // Design: screen, and a mood board of swatches pinned to the wall.
  drawBoardFrame(R, 2, 'screen');
  const mood = ROOM_W * 2 + 98;
  R(C.g4, mood, 24, 22, 18);
  R(C.carbon, mood + 1, 25, 20, 16);
  [[C.yellow, 2, 2], [C.red, 9, 2], [C.paper, 15, 2], [C.g3, 2, 9], [C.yellow, 9, 9]].forEach(([c, x, y]) => R(c, mood + x, 25 + y, 5, 5));

  // Build: screen, and a shelf with the test devices on charge.
  drawBoardFrame(R, 3, 'screen');
  const rack = ROOM_W * 3 + 98;
  R(C.g2, rack, 40, 22, 1);
  for (let i = 0; i < 4; i += 1) {
    R(C.g4, rack + 2 + i * 5, 31, 4, 9);
    R(C.void, rack + 3 + i * 5, 32, 2, 6);
  }

  // Live: one big screen for the finished site.
  const live = LIVE_SCREEN;
  R(C.paper, live.x - 1, live.y - 1, live.w + 2, live.h + 2);
  R(C.void, live.x, live.y, live.w, live.h);
  R(C.g3, live.x + live.w / 2 - 3, live.y + live.h + 1, 6, 2);

  for (let room = 1; room < STAGES.length; room += 1) drawPillar(R, room * ROOM_W);
}

function drawForeground(ctx) {
  const R = painter(ctx);
  for (let room = 0; room < 4; room += 1) drawDesk(R, room);
  drawPlant(R, 117, 90);
  // Words desk: the back of a laptop.
  R(C.g3, ROOM_W + 76, DESK.top - 6, 12, 6);
  R(C.g4, ROOM_W + 81, DESK.top - 4, 2, 2);
  R(C.g4, ROOM_W + 74, DESK.top - 1, 16, 1);
  // Design desk: a drawing tablet and a yellow mug.
  R(C.g2, ROOM_W * 2 + 74, DESK.top - 1, 14, 1);
  R(C.g3, ROOM_W * 2 + 75, DESK.top - 2, 12, 1);
  R(C.yellow, ROOM_W * 2 + 90, DESK.top - 4, 4, 4);
  // Build desk: the back of a laptop.
  R(C.g3, ROOM_W * 3 + 76, DESK.top - 6, 12, 6);
  R(C.red, ROOM_W * 3 + 81, DESK.top - 4, 2, 2);
  R(C.g4, ROOM_W * 3 + 74, DESK.top - 1, 16, 1);
  // Live: a plinth for the phone, and a plant.
  R(C.paper, PLINTH.x, PLINTH.top, 16, 2);
  R(C.g1, PLINTH.x + 2, PLINTH.top + 2, 12, 10);
  R(C.g2, PLINTH.x + 2, PLINTH.top + 2, 12, 1);
  drawPlant(R, ROOM_W * 4 + 116, 90);
  // Brief desk: a mug.
  R(C.paper, 78, DESK.top - 4, 4, 4);
  R(C.paper, 82, DESK.top - 3, 1, 2);
}

// ------------------------------------------------------- what each room does

function drawSign(R, room, active) {
  const text = SIGNS[room];
  const w = textWidth(text) + 6;
  const x = room * ROOM_W + Math.round((ROOM_W - w) / 2);
  R(C.g3, x + 3, 5, 1, 2);
  R(C.g3, x + w - 4, 5, 1, 2);
  R(active ? C.yellow : C.g3, x, 7, w, 9);
  R(active ? C.yellow : C.carbon, x + 1, 8, w - 2, 7);
  drawText(R, text, x + 3, 9, active ? C.void : C.g4);
}

function drawLight(ctx, room, active) {
  const top = 20;
  const cx = room * ROOM_W + STAFF_X;
  ctx.fillStyle = active ? 'rgba(255, 232, 0, 0.07)' : 'rgba(255, 232, 0, 0.025)';
  for (let y = top; y < WALL_BOTTOM + 14; y += 1) {
    const half = 3 + Math.floor((y - top) * 0.45);
    ctx.fillRect(cx - half, y, half * 2 + 1, 1);
  }
  ctx.fillStyle = active ? C.yellow : '#6b6200';
  ctx.fillRect(cx - 3, top, 7, 1);
}

// The brief: notes pinned to the board one after another.
const BRIEF_NOTES = [
  { text: 'WHAT WE DO', bg: C.yellow, ink: C.void },
  { text: 'WHO FOR', bg: C.yellow, ink: C.void },
  { text: 'HOW TO BOOK', bg: C.red, ink: C.paper },
];

function drawBrief(R, w) {
  const bx = BOARD.x + 2;
  if (w > 0.28) drawText(R, 'THE BRIEF', bx + 1, BOARD.y + 3, C.g3);
  BRIEF_NOTES.forEach((note, i) => {
    const a = 0.34 + i * 0.18;
    const t = span(w, a, a + 0.1);
    if (t <= 0) return;
    const y = BOARD.y + 11 + i * 10 - Math.round((1 - ease(t)) * 3);
    R(note.bg, bx, y, 46, 9);
    R(C.void, bx + 42, y - 1, 3, 2); // the pin, in the corner clear of the words
    drawText(R, note.text, bx + 2, y + 2, note.ink, Math.ceil(t * note.text.length));
  });
}

// The words: a sample page typed onto the screen.
const SERVICES = ['CUTS', 'BEARDS', 'KIDS'];
const HEADLINE = 'SHARP CUTS';
const BUTTON = 'BOOK NOW';

function drawWords(R, w, t, animate) {
  const x = ROOM_W + BOARD.x + 3;
  const y = BOARD.y + 3;
  if (w <= 0) return;
  // A faint page outline is there as soon as the courier arrives.
  R(C.g1, x, y, 44, 2);
  R(C.g2, x + 34, y, 10, 2);

  const head = span(w, 0.18, 0.42);
  const list = span(w, 0.42, 0.68);
  const btn = span(w, 0.68, 0.82);
  // The line being typed gets a blinking cursor after its last letter.
  let typing = null;

  if (head > 0) {
    const n = Math.ceil(head * HEADLINE.length);
    const line = drawText(R, HEADLINE, x, y + 4, C.paper, n);
    if (head < 1) typing = line;
  }
  if (list > 0) {
    SERVICES.forEach((label, i) => {
      const t0 = span(list, i / 3, (i + 1) / 3);
      if (t0 <= 0) return;
      const ly = y + 12 + i * 6;
      const n = Math.ceil(t0 * label.length);
      R(C.yellow, x, ly + 1, 2, 2);
      const line = drawText(R, label, x + 4, ly, C.g4, n);
      if (t0 >= 1) R(C.g2, x + 6 + textWidth(label), ly + 2, 40 - 6 - textWidth(label), 1);
      else typing = line;
    });
  }
  if (btn > 0) {
    const bw = Math.round(36 * ease(btn));
    R(C.red, x, y + 30, bw, 8);
    if (btn > 0.5) drawText(R, BUTTON, x + 3, y + 32, C.paper, Math.ceil(((btn - 0.5) / 0.5) * BUTTON.length));
  }
  if (typing && (!animate || Math.floor(t / 400) % 2 === 0)) typing.cursor = C.yellow;
}

// The design: the written pieces arrive loose, then settle into a page.
// Each piece: where it starts (loose) and where it ends (laid out), relative
// to the top-left of the screen's inside.
const PIECES = [
  { id: 'nav', from: [24, 2], to: [0, 0] },
  { id: 'head', from: [6, 26], to: [0, 5] },
  { id: 'image', from: [2, 6], to: [27, 13] },
  { id: 'list', from: [22, 4], to: [0, 14] },
  { id: 'button', from: [26, 30], to: [0, 30] },
];

function drawPiece(R, id, x, y) {
  if (id === 'nav') {
    R(C.red, x, y, 2, 2);
    R(C.g2, x + 4, y, 40, 2);
  } else if (id === 'head') {
    R(C.yellow, x - 1, y - 1, 23, 7);
    drawText(R, 'SHARP', x, y, C.void);
    drawText(R, 'CUTS', x + 24, y, C.paper);
  } else if (id === 'image') {
    R(C.g2, x, y, 17, 13);
    R(C.g3, x + 3, y + 8, 4, 3);
    R(C.g3, x + 6, y + 6, 4, 5);
    R(C.g4, x + 11, y + 3, 3, 3);
  } else if (id === 'list') {
    for (let i = 0; i < 3; i += 1) {
      R(C.yellow, x, y + i * 5 + 1, 2, 2);
      R(C.g4, x + 4, y + i * 5 + 1, 18 - i * 3, 2);
    }
  } else if (id === 'button') {
    R(C.red, x, y, 19, 8);
    drawText(R, 'BOOK', x + 2, y + 2, C.paper);
  }
}

function drawDesign(R, w) {
  if (w <= 0) return;
  const x = ROOM_W * 2 + BOARD.x + 3;
  const y = BOARD.y + 3;
  // The palette goes down first, in the corner.
  [C.yellow, C.red, C.paper].forEach((c, i) => {
    if (span(w, 0.1 + i * 0.05, 0.15 + i * 0.05) > 0) R(c, x + 32 + i * 4, y + 32, 3, 3);
  });
  PIECES.forEach((piece, i) => {
    if (w < 0.16 + i * 0.03) return;
    const t = ease(span(w, 0.34 + i * 0.08, 0.5 + i * 0.08));
    drawPiece(R, piece.id, x + Math.round(lerp(piece.from[0], piece.to[0], t)), y + Math.round(lerp(piece.from[1], piece.to[1], t)));
  });
}

// The build: code types in, a phone preview comes up and the enquiry form
// is filled in and sent.
const CODE = [
  [C.red, 6], [C.g4, 14], [C.yellow, 10], [C.g4, 16], [C.g4, 9], [C.red, 6], [C.yellow, 12], [C.g4, 15],
];

function drawBuild(R, w, t, animate) {
  if (w <= 0) return;
  const x = ROOM_W * 3 + BOARD.x + 3;
  const y = BOARD.y + 3;

  const code = span(w, 0.05, 0.45);
  CODE.forEach(([c, len], i) => {
    const line = span(code, i / CODE.length, (i + 1) / CODE.length);
    if (line > 0) R(c, x + (i % 3 === 0 ? 0 : 2), y + 1 + i * 4, Math.max(1, Math.round(len * line)), 2);
  });

  // The phone preview.
  if (w < 0.3) return;
  const px = x + 26;
  const py = y;
  R(C.g4, px, py, 18, 36);
  R(C.void, px + 1, py + 2, 16, 31);
  R(C.g3, px + 7, py + 34, 4, 1);
  const page = span(w, 0.32, 0.46);
  if (page > 0) {
    R(C.red, px + 2, py + 3, 2, 1);
    R(C.yellow, px + 2, py + 5, Math.round(12 * page), 3);
    R(C.g3, px + 2, py + 10, Math.round(10 * page), 1);
  }
  // The form: two fields fill in, the button is pressed, and it is sent.
  if (w >= 0.5) {
    [0, 1].forEach((i) => {
      const fy = py + 13 + i * 6;
      R(C.g3, px + 2, fy, 14, 5);
      R(C.void, px + 3, fy + 1, 12, 3);
      const fill = span(w, 0.54 + i * 0.09, 0.62 + i * 0.09);
      for (let d = 0; d < Math.round(fill * 5); d += 1) R(C.g4, px + 4 + d * 2, fy + 2, 1, 1);
    });
    const pressed = w >= 0.74 && w < 0.79;
    R(pressed ? C.yellow : C.red, px + 2, py + 26, 14, 5);
  }
  if (w >= 0.8) {
    R(C.void, px + 1, py + 26, 16, 5);
    drawText(R, 'SENT', px + 1, py + 26, C.yellow);
  }

  // A progress bar along the foot of the screen: red while building, yellow when done.
  const done = span(w, 0.05, 0.85);
  R(C.g1, x, y + 36, 22, 1);
  R(done >= 1 ? C.yellow : C.red, x, y + 36, Math.round(22 * done), 1);
}

// Live: the finished page on the big screen, with an on-air badge. The page
// then hands over to a real project, which is drawn by the page, not here.
function drawLive(R, w, t, animate) {
  const s = LIVE_SCREEN;
  if (w <= 0) return;
  const up = ease(span(w, 0.12, 0.34));
  if (up > 0) {
    // The page from Design, at twice the scale, wiping down the screen.
    const x = s.x + 4;
    const y = s.y + 4;
    R(C.red, x, y, 3, 3);
    R(C.g2, x + 6, y + 1, 56, 1);
    R(C.yellow, x, y + 7, 30, 9);
    // The words sit on top of the pixels, so the wipe has to hold them back
    // until it has uncovered their line.
    const shown = Math.round(s.h * up);
    if (shown >= y + 14 - s.y) {
      drawText(R, 'SHARP', x + 2, y + 9, C.void);
      drawText(R, 'CUTS', x + 33, y + 9, C.paper);
    }
    for (let i = 0; i < 3; i += 1) {
      R(C.yellow, x, y + 21 + i * 5, 2, 2);
      R(C.g4, x + 4, y + 21 + i * 5, 22 - i * 4, 2);
    }
    R(C.g2, x + 36, y + 20, 26, 14);
    R(C.g3, x + 41, y + 27, 6, 5);
    R(C.g4, x + 52, y + 23, 4, 4);
    R(C.red, x, y + 36, 22, 3);
    // The wipe: the part of the screen not yet revealed stays dark.
    const hidden = s.h - shown;
    if (hidden > 0) R(C.void, s.x, s.y + s.h - hidden, s.w, hidden);
  }
  if (up >= 1) {
    const on = !animate || Math.floor(t / 600) % 2 === 0;
    R(C.void, s.x + s.w - 21, s.y + 2, 19, 7);
    R(on ? C.red : '#5a0d0d', s.x + s.w - 20, s.y + 4, 3, 3);
    drawText(R, 'LIVE', s.x + s.w - 16, s.y + 3, C.paper);
  }
}

/** How far the real project has grown out of the Live screen, 0 to 1. */
export function liveReveal(progress) {
  return ease(span(roomWork(storyAt(progress), 4), 0.38, 0.72));
}

// What the courier is holding, and where the job is when nobody holds it.
// What leaves each room with the courier. Live keeps the phone.
const OUT = ['folder', 'sheet', 'card', 'phone', null];
const deskSpot = (room, item) => [room * ROOM_W + 105, DESK.top - ITEMS[item][1]];
const plinthSpot = () => [PLINTH.x + 5, PLINTH.top - 8];

function drawJob(R, story, cx, cy) {
  const hands = [Math.round(cx) - 3, cy - 10];
  const { stage } = story;
  const w = roomWork(story, stage);
  const arc = (from, to, t, lift) => [lerp(from[0], to[0], t), lerp(from[1], to[1], t) - Math.sin(t * Math.PI) * lift];

  // Whatever was left behind in rooms already passed.
  for (let room = 1; room < stage; room += 1) drawItem(R, OUT[room - 1], ...deskSpot(room, OUT[room - 1]));

  // Brief: Dot holds up the folder, then hands it across.
  if (stage === 0) {
    const from = [STAFF_X - 3, STAFF_FEET - 10];
    drawItem(R, 'folder', ...arc(from, hands, ease(span(w, 0.04, 0.26)), 7));
    return;
  }

  // Every other room: what came in goes down, and the next thing comes back.
  const incoming = OUT[stage - 1];
  const down = ease(span(w, 0.02, 0.14));
  const rest = stage === 4 ? plinthSpot() : deskSpot(stage, incoming);
  drawItem(R, incoming, ...arc(hands, rest, down, 5));
  if (stage === 4) {
    // On the plinth, the phone shows the site too.
    if (down >= 1) R(C.yellow, rest[0] + 1, rest[1] + 2, 3, 1);
    return;
  }
  const outgoing = OUT[stage];
  const back = ease(span(w, 0.86, 0.98));
  if (back > 0) {
    const from = deskSpot(stage, outgoing);
    drawItem(R, outgoing, ...arc([from[0] - 6, from[1] - 1], hands, back, 6));
  }
}

// ------------------------------------------------------------------ renderer

export function createWalk(canvas, { makeCanvas, family = 'system-ui, sans-serif' }) {
  const ctx = canvas.getContext('2d');
  const background = makeCanvas(WORLD_W, SCENE_H);
  drawBackground(background.getContext('2d'));
  const foreground = makeCanvas(WORLD_W, SCENE_H);
  drawForeground(foreground.getContext('2d'));

  // Everything moving is drawn into a full-width world, then the camera's
  // window of it is copied to the visible canvas.
  const world = makeCanvas(WORLD_W, SCENE_H);
  const wctx = world.getContext('2d');
  wctx.imageSmoothingEnabled = false;
  const R = painter(wctx);

  const look = Object.fromEntries(CAST.map((m) => [m.id, m.look]));
  const frames = new Map([[COURIER.id, buildCharacterFrames(COURIER.look, makeCanvas)]]);
  for (const id of STAFF) if (id) frames.set(id, buildCharacterFrames(look[id], makeCanvas));

  function sprite(id, x, feet, frame = 'stand', bob = 0) {
    const set = frames.get(id);
    wctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    wctx.fillRect(Math.round(x) - 4, feet - 1, 8, 2);
    wctx.drawImage(set[frame], Math.round(x) - SPRITE_W / 2, feet - SPRITE_H + bob);
  }

  /**
   * progress: 0 to 1. timeMs: for ambient details. view: { width } in scene
   * pixels. centre: optional camera centre, defaults to following the story.
   */
  function draw(progress, timeMs, { width, centre, animate = true }) {
    const story = storyAt(progress);
    const brief = roomWork(story, 0);
    const words = roomWork(story, 1);

    textLayer.reset();
    wctx.drawImage(background, 0, 0);

    // Ambient: the clock's hand goes round, once a minute.
    const tick = animate ? Math.floor(timeMs / 1000) % 8 : 1;
    R(C.carbon, 105, 29, 7, 7);
    R(C.paper, 108, 32, 1, 1);
    const hand = [[0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2]][tick];
    R(C.paper, 108 + Math.sign(hand[0]), 32 + Math.sign(hand[1]), 1, 1);
    R(C.red, 108 + hand[0], 32 + hand[1], 1, 1);

    drawBrief(R, brief);
    drawWords(R, words, timeMs, animate);
    drawDesign(R, roomWork(story, 2));
    drawBuild(R, roomWork(story, 3), timeMs, animate);
    drawLive(R, roomWork(story, 4), timeMs, animate);

    STAFF.forEach((id, room) => {
      if (id) sprite(id, room * ROOM_W + STAFF_X, STAFF_FEET);
    });
    wctx.drawImage(foreground, 0, 0);

    for (let room = 0; room < STAGES.length; room += 1) {
      drawSign(R, room, room === story.stage);
      drawLight(wctx, room, room === story.stage);
    }

    // The courier: the legs follow the distance walked, so they stop when
    // the scroll stops.
    const cx = courierX(story);
    const moving = story.walk > 0 && story.walk < 1;
    const stride = Math.floor(cx / 4) % 2;
    sprite(COURIER.id, cx, COURIER_FEET, moving ? (stride ? 'walk1' : 'walk2') : 'stand', moving && stride ? -1 : 0);
    drawJob(R, story, cx, COURIER_FEET);

    // Copy the camera's window to the visible canvas, scaled up by a whole
    // number close to the screen's own pixels, then set the words on top.
    const c = centre ?? cameraCentre(progress);
    const left = Math.round(Math.min(WORLD_W - width, Math.max(0, c - width / 2)));
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const scale = Math.max(2, Math.min(8, Math.ceil(((canvas.clientWidth || width) * dpr) / width)));
    if (canvas.width !== width * scale) canvas.width = width * scale;
    if (canvas.height !== SCENE_H * scale) canvas.height = SCENE_H * scale;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(world, left, 0, width, SCENE_H, 0, 0, width * scale, SCENE_H * scale);
    textLayer.draw(ctx, { left, width, scale, family });
    return { left };
  }

  return { draw };
}
