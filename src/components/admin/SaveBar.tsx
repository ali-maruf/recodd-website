"use client";

import { Button } from "./ui";

/** Sticky footer that appears the moment there is something to save. */
export function SaveBar({
  dirty,
  pending,
  errors,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  pending: boolean;
  errors: string[];
  onSave: () => void;
  onDiscard: () => void;
}) {
  if (!dirty && !errors.length) return null;
  return (
    <div className="sticky bottom-0 z-40 -mx-4 mt-10 border-t-2 border-voltage-yellow bg-void/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8">
      {errors.length > 0 && (
        <ul className="mb-3 max-h-32 overflow-y-auto border-2 border-signal-red p-3 text-xs text-signal-red">
          {errors.map((e) => (
            <li key={e}>• {e}</li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-voltage-yellow">
          <span className="rec-dot block h-2 w-2 bg-signal-red" />
          {pending ? "Saving…" : "Unsaved changes"}
          <span className="hidden text-paper/30 sm:inline">· ⌘S / CTRL+S</span>
        </span>
        <div className="flex gap-2">
          <Button tone="quiet" onClick={onDiscard} disabled={pending}>
            DISCARD
          </Button>
          <Button tone="primary" onClick={onSave} disabled={pending || !dirty}>
            {pending ? "SAVING…" : "SAVE & PUBLISH"}
          </Button>
        </div>
      </div>
    </div>
  );
}
