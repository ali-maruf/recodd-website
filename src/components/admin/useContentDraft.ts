"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Content } from "@/lib/content-types";
import { saveContentAction } from "@/app/admin/actions";
import { toast } from "./ui";

export type Path = (string | number)[];

export function getAt(obj: unknown, path: Path): unknown {
  return path.reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string | number, unknown>)[k]), obj);
}

/** Immutable set: copies only the containers along the path. */
export function setAt<T>(obj: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T;
  const [head, ...rest] = path;
  const container = (Array.isArray(obj) ? [...obj] : { ...(obj as object) }) as Record<string | number, unknown>;
  container[head] = setAt(container[head], rest, value);
  return container as T;
}

/**
 * Draft state for anything that edits content.json: dirty tracking,
 * leave-page warning, Cmd/Ctrl+S, and server validation errors.
 */
export function useContentDraft(initial: Content) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  const update = useCallback((path: Path, value: unknown) => {
    setDraft((d) => setAt(d, path, value));
  }, []);

  const save = useCallback(() => {
    startTransition(async () => {
      try {
        const res = await saveContentAction(draft);
        if (res.ok) {
          setSaved(draft);
          setErrors([]);
          toast("Saved — live on the site now");
          router.refresh();
        } else {
          setErrors(res.errors);
          toast("Not saved — fix the highlighted problems", "error");
        }
      } catch {
        toast("Save failed. Are you still signed in?", "error");
      }
    });
  }, [draft, router]);

  const discard = useCallback(() => {
    setDraft(saved);
    setErrors([]);
  }, [saved]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Cmd/Ctrl+S saves.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return { draft, setDraft, update, save, discard, dirty, pending, errors };
}
