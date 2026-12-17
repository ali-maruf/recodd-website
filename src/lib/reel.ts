import { parseYouTubeId, youtubeThumb } from "./youtube";

export type ReelInput = {
  muxPlaybackId?: string;
  youtubeUrl?: string;
  src?: string;
  poster?: string;
  captions?: string;
  caption?: string;
};

export type ResolvedReel =
  | { kind: "youtube"; id: string; poster: string }
  | { kind: "mux"; playbackId: string; poster: string }
  | { kind: "file"; src: string; poster: string }
  | { kind: "none"; poster: string };

/**
 * One rule for which source wins, used by every video on the site:
 * YouTube link, then Mux, then an uploaded/hosted file.
 */
export function resolveReel(r: ReelInput | undefined): ResolvedReel {
  const poster = r?.poster?.trim() ?? "";
  const yt = parseYouTubeId(r?.youtubeUrl);
  if (yt) return { kind: "youtube", id: yt, poster: poster || youtubeThumb(yt) };
  if (r?.muxPlaybackId?.trim()) {
    const id = r.muxPlaybackId.trim();
    return { kind: "mux", playbackId: id, poster: poster || `https://image.mux.com/${id}/thumbnail.jpg` };
  }
  if (r?.src?.trim()) return { kind: "file", src: r.src.trim(), poster };
  return { kind: "none", poster };
}
