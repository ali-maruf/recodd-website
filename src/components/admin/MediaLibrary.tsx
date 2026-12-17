"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMediaAction } from "@/app/admin/actions";
import { DropZone, UploadQueue } from "./DropZone";
import { MediaThumb } from "./MediaPicker";
import { useUpload, type UploadedFile } from "./useUpload";
import { Button, PageHeader, formatBytes, timeAgo, toast } from "./ui";

type Item = UploadedFile & { usedIn: string[] };
const KINDS = ["all", "video", "image", "captions"] as const;

export default function MediaLibrary({ items }: { items: Item[] }) {
  const router = useRouter();
  const { jobs, upload, cancel, clearFinished, dismiss } = useUpload();
  const [kind, setKind] = useState<(typeof KINDS)[number]>("all");
  const [preview, setPreview] = useState<Item | null>(null);
  const [pending, start] = useTransition();

  const onFiles = async (files: File[]) => {
    const results = await Promise.allSettled(files.map((f) => upload(f)));
    const ok = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.length - ok;
    if (ok) toast(`${ok} file${ok > 1 ? "s" : ""} uploaded`);
    if (failed) toast(`${failed} upload${failed > 1 ? "s" : ""} failed — see below`, "error");
    router.refresh();
    window.setTimeout(clearFinished, 4000);
  };

  const remove = (m: Item) => {
    const short = m.name.replace(/^[a-z0-9]+-/, "");
    // Files in use get a louder warning from the server's usage check below.
    if (!m.usedIn.length && !confirm(`Delete ${short}? This can't be undone.`)) return;
    start(async () => {
      let res = await deleteMediaAction(m.url);
      if (!res.ok && res.usedIn?.length) {
        const where = res.usedIn.map((u) => `• ${u}`).join("\n");
        if (!confirm(`${short} is live on the site:\n\n${where}\n\nDelete anyway? Those spots will go empty.`)) return;
        res = await deleteMediaAction(m.url, true);
      }
      if (res.ok) {
        toast("Deleted");
        setPreview(null);
        router.refresh();
      } else {
        toast("Couldn't delete", "error");
      }
    });
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      toast("Couldn't copy", "error");
    }
  };

  const shown = items.filter((m) => kind === "all" || m.kind === kind);
  const totalSize = items.reduce((n, m) => n + m.size, 0);

  return (
    <div>
      <PageHeader
        title="Media library"
        sub={`${items.length} files · ${formatBytes(totalSize)}. Everything uploaded anywhere in the admin lands here.`}
      />

      <DropZone kind="any" onFiles={onFiles} />
      <UploadQueue jobs={jobs} onCancel={cancel} onDismiss={dismiss} />

      <div className="mb-4 mt-8 flex flex-wrap gap-1">
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={`border-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] ${
              kind === k ? "border-voltage-yellow bg-voltage-yellow text-void" : "border-paper/15 text-paper/60 hover:text-paper"
            }`}
          >
            {k === "all" ? "ALL" : k === "captions" ? "CAPTIONS" : `${k}S`}{" "}
            <span className="opacity-60">{k === "all" ? items.length : items.filter((m) => m.kind === k).length}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="border-2 border-dashed border-paper/10 py-16 text-center font-mono text-xs uppercase text-paper/40">
          Nothing uploaded yet
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {shown.map((m) => (
            <li key={m.name} className="flex flex-col border-2 border-paper/10 bg-carbon">
              <button
                type="button"
                onClick={() => setPreview(m)}
                className="relative block bg-void hover:outline hover:outline-2 hover:outline-voltage-yellow"
                style={{ aspectRatio: m.kind === "video" ? "9 / 16" : "1 / 1" }}
                aria-label={`Preview ${m.name}`}
              >
                <MediaThumb url={m.url} kind={m.kind} />
                {m.usedIn.length > 0 && (
                  <span className="absolute left-1.5 top-1.5 bg-voltage-yellow px-1.5 py-0.5 font-mono text-[9px] tracking-[0.1em] text-void">
                    IN USE
                  </span>
                )}
              </button>
              <div className="flex flex-1 flex-col gap-1 p-2">
                <span className="truncate text-[11px] text-paper/80" title={m.name}>
                  {m.name.replace(/^[a-z0-9]+-/, "")}
                </span>
                <span className="flex justify-between font-mono text-[10px] text-paper/35">
                  <span>{formatBytes(m.size)}</span>
                  <span>{timeAgo(m.createdAt)}</span>
                </span>
                <span className="mt-1 flex gap-1">
                  <Button size="sm" tone="quiet" className="flex-1 !px-1" onClick={() => void copy(m.url)}>
                    COPY
                  </Button>
                  <Button size="sm" tone="quiet" className="flex-1 !px-1 hover:!text-signal-red" disabled={pending} onClick={() => remove(m)}>
                    DELETE
                  </Button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-void/90 p-6"
          onMouseDown={(e) => e.target === e.currentTarget && setPreview(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Preview"
        >
          <div className="flex max-h-full w-full max-w-4xl flex-col gap-4 md:flex-row">
            <div className="flex max-h-[80vh] flex-1 items-center justify-center bg-void">
              {preview.kind === "video" ? (
                <video src={preview.url} controls autoPlay playsInline className="max-h-[80vh] max-w-full" />
              ) : preview.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.url} alt="" className="max-h-[80vh] max-w-full object-contain" />
              ) : (
                <iframe src={preview.url} title="Captions" className="h-[60vh] w-full bg-paper" />
              )}
            </div>
            <aside className="w-full shrink-0 border-2 border-paper/10 bg-carbon p-4 md:w-72">
              <p className="break-all text-sm text-paper">{preview.name.replace(/^[a-z0-9]+-/, "")}</p>
              <p className="mt-1 font-mono text-[10px] text-paper/40">
                {formatBytes(preview.size)} · {timeAgo(preview.createdAt)}
              </p>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/40">Used in</p>
              {preview.usedIn.length ? (
                <ul className="mt-1 text-xs text-voltage-yellow">
                  {preview.usedIn.map((u) => (
                    <li key={u}>• {u}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-paper/40">Not used on the site</p>
              )}
              <div className="mt-5 flex flex-col gap-2">
                <Button tone="ghost" onClick={() => void copy(preview.url)}>COPY LINK</Button>
                <a href={preview.url} target="_blank" rel="noreferrer" className="border-2 border-paper/30 px-4 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-paper hover:border-voltage-yellow hover:text-voltage-yellow">
                  OPEN ORIGINAL ↗
                </a>
                <Button tone="danger" disabled={pending} onClick={() => remove(preview)}>DELETE</Button>
                <Button tone="quiet" onClick={() => setPreview(null)}>CLOSE</Button>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
