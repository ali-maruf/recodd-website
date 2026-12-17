"use client";

import { useState } from "react";
import { MediaPicker, MediaThumb } from "./MediaPicker";
import { Button, Label, inputClass } from "./ui";

type Kind = "video" | "image" | "captions";

/**
 * One media URL: preview, pick/upload, clear, or paste a URL by hand
 * (useful for a CDN link or a file already in /public).
 */
export function MediaInput({
  label,
  kind,
  value,
  onChange,
  hint,
}: {
  label: string;
  kind: Kind;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  const [picking, setPicking] = useState(false);
  const [manual, setManual] = useState(false);
  const aspect = kind === "video" ? "9 / 16" : kind === "image" ? "4 / 5" : "3 / 1";

  return (
    <div>
      <Label hint={hint}>{label}</Label>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="relative w-20 shrink-0 overflow-hidden border-2 border-paper/15 bg-void transition-colors hover:border-voltage-yellow"
          style={{ aspectRatio: aspect }}
          aria-label={value ? `Change ${label}` : `Choose ${label}`}
        >
          {value ? (
            <MediaThumb url={value} kind={kind} />
          ) : (
            <span className="flex h-full items-center justify-center font-mono text-[18px] text-paper/25">+</span>
          )}
        </button>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
          {manual ? (
            <input
              className={inputClass}
              value={value}
              autoFocus
              placeholder="/media/… or https://…"
              onChange={(e) => onChange(e.target.value)}
              onBlur={() => setManual(false)}
            />
          ) : (
            <p className="truncate text-xs text-paper/60" title={value}>
              {value ? value.replace(/^\/media\/[a-z0-9]+-/, "") : <span className="text-paper/30">Nothing set</span>}
            </p>
          )}
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" tone="primary" onClick={() => setPicking(true)}>
              {value ? "REPLACE" : "UPLOAD / CHOOSE"}
            </Button>
            <Button size="sm" tone="quiet" onClick={() => setManual((m) => !m)}>
              PASTE URL
            </Button>
            {value && (
              <Button size="sm" tone="quiet" onClick={() => onChange("")}>
                REMOVE
              </Button>
            )}
          </div>
        </div>
      </div>

      <MediaPicker open={picking} kind={kind} onClose={() => setPicking(false)} onPick={onChange} />
    </div>
  );
}
