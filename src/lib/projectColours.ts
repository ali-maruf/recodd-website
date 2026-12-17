import "server-only";
import path from "node:path";
import sharp from "sharp";

/**
 * Each project's own colours, read from its real screenshot, so its arcade
 * cabinet carries the client's palette rather than ours. "base" is the
 * most common colour (usually the page background) and "accent" the most
 * common strong colour. Falls back to the studio's red on anything it
 * cannot read (a remote image, a missing file).
 */
export type ProjectColours = { base: string; accent: string; ink: string };

const FALLBACK: ProjectColours = { base: "#161616", accent: "#ff1a1a", ink: "#fafafa" };
const cache = new Map<string, ProjectColours>();

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const lum = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

export async function projectColours(cover: string): Promise<ProjectColours> {
  const src = cover.trim();
  if (!src.startsWith("/") || src.startsWith("//")) return FALLBACK;
  const hit = cache.get(src);
  if (hit) return hit;
  try {
    const file = path.join(process.cwd(), "public", path.normalize(src).replace(/^(\.\.[/\\])+/, ""));
    const { data, info } = await sharp(file).resize(64, 38, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const bins = new Map<number, { n: number; r: number; g: number; b: number }>();
    for (let i = 0; i < data.length; i += info.channels) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const bin = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
      bin.n++;
      bin.r += r;
      bin.g += g;
      bin.b += b;
      bins.set(key, bin);
    }
    let base = { n: 0, r: 0, g: 0, b: 0 };
    let accent: typeof base | null = null;
    let accentScore = 0;
    for (const bin of bins.values()) {
      if (bin.n > base.n) base = bin;
      const r = bin.r / bin.n;
      const g = bin.g / bin.n;
      const b = bin.b / bin.n;
      const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      const score = bin.n * sat * sat;
      if (sat > 0.3 && score > accentScore) {
        accentScore = score;
        accent = bin;
      }
    }
    const br = base.r / base.n;
    const bg = base.g / base.n;
    const bb = base.b / base.n;
    const out: ProjectColours = {
      base: hex(br, bg, bb),
      accent: accent ? hex(accent.r / accent.n, accent.g / accent.n, accent.b / accent.n) : lum(br, bg, bb) > 0.5 ? "#121110" : "#fafafa",
      ink: lum(br, bg, bb) > 0.5 ? "#121110" : "#fafafa",
    };
    cache.set(src, out);
    return out;
  } catch {
    return FALLBACK;
  }
}
