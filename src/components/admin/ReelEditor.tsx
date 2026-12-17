"use client";

import { useState } from "react";
import { parseYouTubeId, youtubeThumb } from "@/lib/youtube";
import { MediaInput } from "./MediaInput";
import { Button, Label, inputClass } from "./ui";

export type ReelValue = {
  muxPlaybackId: string;
  youtubeUrl: string;
  src: string;
  poster: string;
  caption?: string;
  captions?: string;
  note?: string;
};

type Source = "file" | "youtube" | "mux";

function currentSource(r: ReelValue): Source {
  if (r.youtubeUrl) return "youtube";
  if (r.muxPlaybackId) return "mux";
  return "file";
}

/**
 * Edits one video slot. The source switch keeps exactly one of
 * file / YouTube / Mux populated, so the site never has to guess which
 * one the admin meant.
 */
export function ReelEditor({
  value,
  onChange,
  title,
}: {
  value: ReelValue;
  onChange: (next: ReelValue) => void;
  title?: string;
}) {
  const [source, setSource] = useState<Source>(currentSource(value));
  const [showMux, setShowMux] = useState(Boolean(value.muxPlaybackId));
  const set = (patch: Partial<ReelValue>) => onChange({ ...value, ...patch });

  const switchTo = (s: Source) => {
    setSource(s);
    // Clear the other sources; the one being switched to is kept.
    if (s === "file") set({ youtubeUrl: "", muxPlaybackId: "" });
    if (s === "youtube") set({ src: "", muxPlaybackId: "" });
    if (s === "mux") set({ src: "", youtubeUrl: "" });
  };

  const ytId = parseYouTubeId(value.youtubeUrl);
  const ytInvalid = Boolean(value.youtubeUrl) && !ytId;

  const tabs: { id: Source; label: string }[] = [
    { id: "file", label: "UPLOAD FILE" },
    { id: "youtube", label: "YOUTUBE LINK" },
    ...(showMux ? [{ id: "mux" as Source, label: "MUX" }] : []),
  ];

  return (
    <div className="border-2 border-paper/10 bg-void/60 p-4">
      {title && <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-voltage-yellow">{title}</p>}

      <div className="mb-4 flex flex-wrap gap-1" role="tablist" aria-label="Video source">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={source === t.id}
            onClick={() => switchTo(t.id)}
            className={`border-2 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
              source === t.id
                ? "border-voltage-yellow bg-voltage-yellow text-void"
                : "border-paper/15 text-paper/60 hover:border-paper/40 hover:text-paper"
            }`}
          >
            {t.label}
          </button>
        ))}
        {!showMux && (
          <button
            type="button"
            onClick={() => setShowMux(true)}
            className="ml-auto font-mono text-[10px] uppercase tracking-[0.12em] text-paper/30 hover:text-paper/60"
          >
            + MUX
          </button>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          {source === "file" && (
            <MediaInput label="Video file" kind="video" value={value.src} onChange={(v) => set({ src: v })} hint="MP4 / MOV / WEBM" />
          )}

          {source === "youtube" && (
            <div>
              <Label hint="Shorts and normal videos both work">YouTube link</Label>
              <input
                className={`${inputClass} ${ytInvalid ? "border-signal-red focus:border-signal-red" : ""}`}
                value={value.youtubeUrl}
                placeholder="https://youtube.com/shorts/…"
                onChange={(e) => set({ youtubeUrl: e.target.value.trim() })}
              />
              {ytInvalid && (
                <p className="mt-1.5 font-mono text-[10px] uppercase text-signal-red">
                  That doesn&apos;t look like a YouTube link
                </p>
              )}
              {ytId && (
                <div className="mt-3 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={youtubeThumb(ytId)} alt="" className="h-16 w-28 border-2 border-paper/15 object-cover" />
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[10px] uppercase text-voltage-yellow">✓ LINKED · {ytId}</span>
                    <a
                      href={`https://www.youtube.com/watch?v=${ytId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[10px] uppercase text-paper/50 underline hover:text-paper"
                    >
                      OPEN ON YOUTUBE ↗
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          {source === "mux" && (
            <div>
              <Label hint="From your Mux dashboard">Mux playback ID</Label>
              <input
                className={inputClass}
                value={value.muxPlaybackId}
                placeholder="a4nOgmxGWg6gULfcBbAa…"
                onChange={(e) => set({ muxPlaybackId: e.target.value.trim() })}
              />
            </div>
          )}
        </div>

        <MediaInput
          label="Cover image"
          kind="image"
          value={value.poster}
          onChange={(v) => set({ poster: v })}
          hint={source === "youtube" ? "Optional — YouTube's thumbnail is used if empty" : "Shown before it plays"}
        />

        {"caption" in value && (
          <div>
            <Label>Caption under the video</Label>
            <input className={inputClass} value={value.caption ?? ""} onChange={(e) => set({ caption: e.target.value })} />
          </div>
        )}

        {"captions" in value && source === "file" && (
          <MediaInput
            label="Captions file (.vtt)"
            kind="captions"
            value={value.captions ?? ""}
            onChange={(v) => set({ captions: v })}
            hint="Accessibility subtitles"
          />
        )}
      </div>

      {source === "youtube" && title?.toLowerCase().includes("hero") && (
        <p className="mt-4 font-mono text-[10px] uppercase leading-relaxed tracking-[0.1em] text-paper/40">
          Note: YouTube can&apos;t run through the hero&apos;s glitch shader. It plays as a clean background loop.
          Upload a file to get the full effect.
        </p>
      )}
      {source === "file" && !value.src && (
        <Button tone="quiet" size="sm" className="mt-2 -ml-2.5" onClick={() => switchTo("youtube")}>
          NO FILE? USE A YOUTUBE LINK INSTEAD →
        </Button>
      )}
    </div>
  );
}
