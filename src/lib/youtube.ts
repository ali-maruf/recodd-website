/**
 * YouTube link handling. Accepts every URL shape people actually paste:
 *   youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /embed/ID, /live/ID,
 *   m.youtube.com, music.youtube.com, or a bare 11-character ID.
 */
const ID = /^[A-Za-z0-9_-]{11}$/;

export function parseYouTubeId(input: string | undefined | null): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  if (ID.test(raw)) return raw;

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^(www|m|music)\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return ID.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v && ID.test(v)) return v;
    const m = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }
  return null;
}

export function youtubeThumb(id: string, quality: "hq" | "max" = "hq") {
  return `https://i.ytimg.com/vi/${id}/${quality === "max" ? "maxresdefault" : "hqdefault"}.jpg`;
}

/** Privacy-enhanced embed. Background mode loops silently with no chrome. */
export function youtubeEmbed(id: string, mode: "player" | "background" = "player") {
  const p = new URLSearchParams({ rel: "0", modestbranding: "1", playsinline: "1" });
  if (mode === "background") {
    p.set("autoplay", "1");
    p.set("mute", "1");
    p.set("controls", "0");
    p.set("loop", "1");
    p.set("playlist", id); // `loop` only works with a playlist of itself.
    p.set("disablekb", "1");
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${p.toString()}`;
}
