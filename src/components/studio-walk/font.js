// The words in the walk scene (signs, notes on the board, the typed page, the
// button) are set in a real typeface, drawn at screen resolution over the
// pixel art so they stay sharp and readable at any size.
//
// While a frame is drawn, each word is queued in scene pixels. After the
// pixel art has been scaled up, drawQueued sets them in the same place.

// Each line keeps the box the old 3 x 5 pixel font gave it: 4 pixels a
// character. Text wider than its box is narrowed to fit, never overflows.
export function textWidth(text) {
  return text.length ? text.length * 4 - 1 : 0;
}

// Text is 5 scene pixels tall (cap height) and sits with its top at y.
const CAP = 5;
const SIZE = 7.2; // font size in scene pixels for a 5 pixel cap height

export function createTextLayer() {
  let queue = [];

  return {
    reset() {
      queue = [];
    },
    /**
     * Queues text with its top-left corner at x, y (scene pixels). max shows
     * only the first max characters (for typing); the line keeps the size and
     * squeeze of the whole text, so letters do not shift as it types in.
     * Returns the entry, so a caller can mark it for a cursor.
     */
    add(text, x, y, colour, max = Infinity, fit = textWidth(text)) {
      const entry = { full: text, text: text.slice(0, Math.max(0, max)), x, y, colour, fit, cursor: null };
      queue.push(entry);
      return entry;
    },
    /** Sets every queued line on ctx, which shows the scene from left at scale. */
    draw(ctx, { left, width, scale, family }) {
      ctx.save();
      ctx.font = `600 ${SIZE * scale}px ${family}`;
      ctx.textBaseline = 'alphabetic';
      for (const t of queue) {
        if (t.x + t.fit < left || t.x > left + width) continue;
        const full = ctx.measureText(t.full).width / scale;
        const squeeze = full > t.fit ? t.fit / full : 1;
        ctx.save();
        ctx.translate((t.x - left) * scale, (t.y + CAP) * scale);
        ctx.scale(squeeze, 1);
        ctx.fillStyle = t.colour;
        if (t.text) ctx.fillText(t.text, 0, 0);
        if (t.cursor) {
          const at = t.text ? ctx.measureText(t.text).width : 0;
          ctx.fillStyle = t.cursor;
          ctx.fillRect(at + scale * 0.6, -CAP * scale, scale / squeeze, CAP * scale);
        }
        ctx.restore();
      }
      ctx.restore();
    },
  };
}
