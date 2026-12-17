"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type UploadedFile = {
  name: string;
  url: string;
  kind: "video" | "image" | "captions";
  size: number;
  createdAt: string;
};

export type UploadJob = {
  id: string;
  fileName: string;
  size: number;
  loaded: number;
  status: "uploading" | "done" | "error";
  error?: string;
  result?: UploadedFile;
};

/**
 * Upload with real progress. fetch() can't report upload progress, so this
 * uses XHR and sends the raw file as the body (the server streams it).
 */
export function useUpload() {
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const xhrs = useRef(new Map<string, XMLHttpRequest>());

  const patch = (id: string, p: Partial<UploadJob>) =>
    setJobs((js) => js.map((j) => (j.id === id ? { ...j, ...p } : j)));

  const upload = useCallback((file: File): Promise<UploadedFile> => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const { max, label } = uploadLimit();
    setJobs((js) => [...js, { id, fileName: file.name, size: file.size, loaded: 0, status: "uploading" }]);

    // Refuse oversize files up front. The server would too, but it answers
    // before the body finishes, and browsers often report that as a vague
    // network error instead of the real reason.
    if (file.size > max) {
      const msg = `Over the ${label} limit (${(file.size / 1024 ** 2).toFixed(0)} MB)`;
      patch(id, { status: "error", error: msg });
      return Promise.reject(new Error(msg));
    }
    if (file.size === 0) {
      patch(id, { status: "error", error: "That file is empty" });
      return Promise.reject(new Error("That file is empty"));
    }

    // On a host with no disk, the browser uploads straight to Blob storage.
    // The file never passes through the site's own server, which would cap
    // it at 4.5 MB.
    if (storageMode() === "cloud") {
      // Say why up front. Without this the Blob library reports its own
      // generic "Failed to retrieve the client token", which explains
      // nothing to whoever is trying to upload a photo.
      if (!blobReady()) {
        const msg = "Image storage isn't set up yet — add Blob under Storage in Vercel, then redeploy.";
        patch(id, { status: "error", error: msg });
        return Promise.reject(new Error(msg));
      }
      return (async () => {
        try {
          const { upload: toBlob } = await import("@vercel/blob/client");
          const blob = await toBlob(file.name, file, {
            access: "public",
            handleUploadUrl: "/api/admin/blob-upload",
            onUploadProgress: ({ loaded }) => patch(id, { loaded }),
          });
          const done: UploadedFile = {
            name: blob.pathname,
            url: blob.url,
            kind: kindFromName(blob.pathname),
            size: file.size,
            createdAt: new Date().toISOString(),
          };
          patch(id, { status: "done", loaded: file.size, result: done });
          return done;
        } catch (err) {
          const raw = (err as Error).message || "Upload failed";
          // Translate the library's generic failures into something usable.
          const msg = /client token/i.test(raw)
            ? "Upload was refused. Check you are still signed in, and that Blob is connected in Vercel."
            : raw;
          patch(id, { status: "error", error: msg });
          throw new Error(msg);
        }
      })();
    }

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhrs.current.set(id, xhr);
      xhr.open("POST", `/api/admin/upload?filename=${encodeURIComponent(file.name)}`);
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      xhr.upload.onprogress = (e) => e.lengthComputable && patch(id, { loaded: e.loaded });

      const fail = (msg: string) => {
        xhrs.current.delete(id);
        patch(id, { status: "error", error: msg });
        reject(new Error(msg));
      };

      xhr.onload = () => {
        xhrs.current.delete(id);
        let body: { error?: string } & Partial<UploadedFile> = {};
        try {
          body = JSON.parse(xhr.responseText);
        } catch {
          /* non-JSON error page */
        }
        if (xhr.status >= 200 && xhr.status < 300 && body.url) {
          patch(id, { status: "done", loaded: file.size, result: body as UploadedFile });
          resolve(body as UploadedFile);
        } else if (xhr.status === 401) {
          fail("Your session expired. Sign in again.");
        } else {
          fail(body.error ?? `Upload failed (${xhr.status})`);
        }
      };
      xhr.onerror = () =>
        fail(
          file.size > max * 0.95
            ? `Rejected — likely over the ${label} limit`
            : "Network error — check the connection and retry."
        );
      xhr.onabort = () => fail("Cancelled");
      xhr.send(file);
    });
  }, []);

  const cancel = useCallback((id: string) => xhrs.current.get(id)?.abort(), []);
  // Successful uploads tidy themselves away; failures stay until dismissed,
  // so the reason is still on screen when someone looks.
  const clearFinished = useCallback(() => setJobs((js) => js.filter((j) => j.status !== "done")), []);
  const dismiss = useCallback((id: string) => setJobs((js) => js.filter((j) => j.id !== id)), []);

  return { jobs, upload, cancel, clearFinished, dismiss };
}

/** The upload limit label, read after mount so it matches the server. */
export function useUploadLimitLabel() {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => setLabel(uploadLimit().label), []);
  return label;
}

/** Whether image storage (Vercel Blob) is actually connected. */
function blobReady(): boolean {
  if (typeof document === "undefined") return false;
  return document.querySelector<HTMLElement>("[data-blob]")?.dataset.blob === "on";
}

/** "cloud" when the server stores uploads in Blob rather than on disk. */
function storageMode(): "cloud" | "files" {
  if (typeof document === "undefined") return "files";
  return document.querySelector<HTMLElement>("[data-storage]")?.dataset.storage === "cloud"
    ? "cloud"
    : "files";
}

function kindFromName(name: string): UploadedFile["kind"] {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["mp4", "m4v", "webm", "mov"].includes(ext)) return "video";
  if (ext === "vtt") return "captions";
  return "image";
}

/** Limit published by the admin shell (see admin/(panel)/layout.tsx). */
function uploadLimit() {
  const el = typeof document !== "undefined" ? document.querySelector<HTMLElement>("[data-upload-max]") : null;
  const max = Number(el?.dataset.uploadMax) || 1024 ** 3;
  return { max, label: el?.dataset.uploadMaxLabel || "1 GB" };
}

export function acceptFor(kind: "video" | "image" | "captions" | "any") {
  if (kind === "video") return "video/mp4,video/webm,video/quicktime,.mp4,.m4v,.webm,.mov";
  if (kind === "image") return "image/jpeg,image/png,image/webp,image/avif,image/gif";
  if (kind === "captions") return ".vtt,text/vtt";
  return "video/*,image/*,.vtt";
}
