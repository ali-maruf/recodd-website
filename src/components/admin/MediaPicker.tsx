"use client";

import { useCallback, useEffect, useState } from "react";
import { listMediaAction } from "@/app/admin/actions";
import { DropZone, UploadQueue } from "./DropZone";
import { useUpload, type UploadedFile } from "./useUpload";
import { Button, Modal, formatBytes, timeAgo, toast } from "./ui";

type Kind = "video" | "image" | "captions";
type LibraryItem = UploadedFile & { usedIn: string[] };

export function MediaThumb({ url, kind, className = "" }: { url: string; kind: Kind; className?: string }) {
  if (kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  }
  if (kind === "video") {
    // #t=0.5 makes the browser paint a real frame instead of black.
    return <video src={`${url}#t=0.5`} muted playsInline preload="metadata" className={`h-full w-full object-cover ${className}`} />;
  }
  return (
    <span className={`flex h-full w-full items-center justify-center font-mono text-xs text-paper/40 ${className}`}>
      .VTT
    </span>
  );
}

/**
 * Choose an existing upload or add a new one. Uploading from inside the
 * picker selects the file immediately, which is what people expect.
 */
export function MediaPicker({
  open,
  kind,
  onClose,
  onPick,
}: {
  open: boolean;
  kind: Kind;
  onClose: () => void;
  onPick: (url: string) => void;
}) {
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [query, setQuery] = useState("");
  const { jobs, upload, cancel, dismiss } = useUpload();

  const load = useCallback(async () => {
    try {
      setItems(await listMediaAction());
    } catch {
      toast("Couldn't load the media library", "error");
      setItems([]);
    }
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const onFiles = async (files: File[]) => {
    try {
      const done = await upload(files[0]);
      toast("Uploaded");
      onPick(done.url);
      onClose();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const shown = (items ?? []).filter(
    (m) => m.kind === kind && (!query || m.name.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <Modal open={open} onClose={onClose} title={`CHOOSE ${kind === "captions" ? "CAPTIONS" : kind.toUpperCase()}`} wide>
      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div>
          <div className="mb-4 flex items-center gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search uploads…"
              className="w-full border-2 border-paper/15 bg-void px-3 py-2 text-sm text-paper outline-none focus:border-voltage-yellow"
            />
            <span className="shrink-0 font-mono text-[10px] text-paper/40">{shown.length} FILES</span>
          </div>

          {items === null ? (
            <p className="py-16 text-center font-mono text-xs text-paper/40">LOADING…</p>
          ) : shown.length === 0 ? (
            <p className="border-2 border-dashed border-paper/10 py-16 text-center font-mono text-xs text-paper/40">
              NOTHING HERE YET — UPLOAD ONE ON THE RIGHT
            </p>
          ) : (
            <ul className="grid max-h-[55vh] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
              {shown.map((m) => (
                <li key={m.name}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(m.url);
                      onClose();
                    }}
                    className="group block w-full border-2 border-paper/10 bg-void text-left transition-colors hover:border-voltage-yellow focus-visible:border-voltage-yellow"
                  >
                    <span className="block bg-void" style={{ aspectRatio: kind === "video" ? "9 / 16" : "1 / 1" }}>
                      <MediaThumb url={m.url} kind={m.kind} />
                    </span>
                    <span className="block truncate px-2 pt-2 text-[11px] text-paper/80">{m.name.replace(/^[a-z0-9]+-/, "")}</span>
                    <span className="flex justify-between px-2 pb-2 pt-0.5 font-mono text-[10px] text-paper/35">
                      <span>{formatBytes(m.size)}</span>
                      <span>{m.usedIn.length ? "IN USE" : timeAgo(m.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <DropZone kind={kind} onFiles={onFiles} multiple={false} compact />
          <UploadQueue jobs={jobs} onCancel={cancel} onDismiss={dismiss} />
          <Button tone="quiet" size="sm" className="mt-3" onClick={() => void load()}>
            REFRESH LIBRARY
          </Button>
        </div>
      </div>
    </Modal>
  );
}
