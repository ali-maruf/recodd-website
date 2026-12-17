"use client";

import { useRef, useState } from "react";
import { acceptFor, useUploadLimitLabel, type UploadJob } from "./useUpload";
import { Button, formatBytes } from "./ui";

/** Drag-and-drop target plus a file button. Multiple files allowed. */
export function DropZone({
  kind,
  onFiles,
  multiple = true,
  compact = false,
}: {
  kind: "video" | "image" | "captions" | "any";
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const limit = useUploadLimitLabel();

  const words =
    kind === "video" ? "VIDEO (MP4, MOV, WEBM)" : kind === "image" ? "IMAGE (JPG, PNG, WEBP)" : kind === "captions" ? "CAPTIONS (.VTT)" : "VIDEO, IMAGE OR .VTT";

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}
      className={`flex flex-col items-center justify-center gap-3 border-2 border-dashed text-center transition-colors ${
        compact ? "px-4 py-6" : "px-6 py-12"
      } ${over ? "border-voltage-yellow bg-voltage-yellow/10" : "border-paper/20"}`}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-paper/60">
        {over ? "DROP TO UPLOAD" : `DRAG A ${words} HERE`}
      </p>
      <Button tone="primary" onClick={() => input.current?.click()}>
        CHOOSE FILE{multiple ? "S" : ""}
      </Button>
      <p className="font-mono text-[10px] text-paper/30">{limit ? `UP TO ${limit} EACH` : "\u00a0"}</p>
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept={acceptFor(kind)}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </div>
  );
}

export function UploadQueue({
  jobs,
  onCancel,
  onDismiss,
}: {
  jobs: UploadJob[];
  onCancel: (id: string) => void;
  onDismiss?: (id: string) => void;
}) {
  if (!jobs.length) return null;
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {jobs.map((j) => {
        const pct = j.size ? Math.round((j.loaded / j.size) * 100) : 0;
        return (
          <li key={j.id} className="border-2 border-paper/10 bg-void p-3">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate text-paper/80">{j.fileName}</span>
              <span
                className={`shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] ${
                  j.status === "error" ? "text-signal-red" : j.status === "done" ? "text-voltage-yellow" : "text-paper/50"
                }`}
              >
                {j.status === "uploading" && `${pct}% · ${formatBytes(j.loaded)} / ${formatBytes(j.size)}`}
                {j.status === "done" && "UPLOADED"}
                {j.status === "error" && j.error}
              </span>
            </div>
            <div className="mt-2 h-1.5 bg-paper/10">
              <div
                className={`h-full transition-[width] ${j.status === "error" ? "bg-signal-red" : "bg-voltage-yellow"}`}
                style={{ width: `${j.status === "done" ? 100 : pct}%` }}
              />
            </div>
            {j.status === "uploading" && (
              <Button tone="quiet" size="sm" className="mt-1 -ml-2.5" onClick={() => onCancel(j.id)}>
                CANCEL
              </Button>
            )}
            {j.status === "error" && onDismiss && (
              <Button tone="quiet" size="sm" className="mt-1 -ml-2.5" onClick={() => onDismiss(j.id)}>
                DISMISS
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
