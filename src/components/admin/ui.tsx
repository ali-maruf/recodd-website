"use client";

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

const dateFmt = new Intl.DateTimeFormat("en-AU", {
  timeZone: "Australia/Sydney",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(iso: string) {
  return dateFmt.format(new Date(iso));
}

export function timeAgo(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return formatDate(iso);
}

/** "primaryCta" -> "Primary CTA", "muxPlaybackId" -> "Mux Playback ID". */
const LABELS: Record<string, string> = {
  cta: "Button",
  primaryCta: "Main button",
  secondaryCta: "Second button",
  href: "Links to",
  sub: "Subheading",
  eyebrow: "Small label above heading",
  line: "Description",
  h: "Heading",
  p: "Paragraph",
  q: "Question",
  a: "Answer",
  n: "Number",
  t: "Time",
  abn: "ABN",
  abnNote: "ABN note",
  url: "Site URL",
  src: "Video file",
  youtubeUrl: "YouTube link",
  muxPlaybackId: "Mux playback ID",
  poster: "Cover image",
  captions: "Captions file (.vtt)",
  photo: "Portrait",
  gstNote: "GST note",
  kicker: "Kicker line",
  madeIn: "Made-in mark",
  cat: "Category",
  spec: "Spec",
  code: "Code",
  resultsNote: "Results footnote",
  metric: "Headline metric",
  niche: "Industry filter",
  oneShoot: "One shoot, one month",
  shot: "What we shot",
  delta: "Change",
};

export function humanize(key: string) {
  if (LABELS[key]) return LABELS[key];
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

type Tone = "primary" | "ghost" | "danger" | "quiet";

const TONES: Record<Tone, string> = {
  primary: "border-voltage-yellow bg-voltage-yellow text-void hover:bg-paper hover:border-paper",
  ghost: "border-paper/30 text-paper hover:border-voltage-yellow hover:text-voltage-yellow",
  danger: "border-signal-red/60 text-signal-red hover:bg-signal-red hover:text-paper hover:border-signal-red",
  quiet: "border-transparent text-paper/60 hover:text-voltage-yellow",
};

export function Button({
  tone = "ghost",
  size = "md",
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; size?: "sm" | "md" }) {
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex items-center justify-center gap-2 border-2 font-mono uppercase tracking-[0.12em] transition-colors disabled:pointer-events-none disabled:opacity-40 ${
        size === "sm" ? "px-2.5 py-1.5 text-[10px]" : "px-4 py-2.5 text-[11px]"
      } ${TONES[tone]} ${className}`}
    />
  );
}

export function PageHeader({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-paper/10 pb-6">
      <div>
        <h1 className="t-display text-3xl text-paper md:text-4xl">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-sm text-paper/55">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`border-2 border-paper/10 bg-carbon ${className}`}>{children}</div>;
}

export function Label({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <span className="mb-1.5 flex items-baseline justify-between gap-3">
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">{children}</span>
      {hint && <span className="font-mono text-[10px] text-paper/30">{hint}</span>}
    </span>
  );
}

export const inputClass =
  "w-full border-2 border-paper/15 bg-void px-3 py-2 text-sm text-paper placeholder:text-paper/25 outline-none transition-colors focus:border-voltage-yellow";

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

type ToastMsg = { id: number; text: string; tone: "ok" | "error" };

export function toast(text: string, tone: "ok" | "error" = "ok") {
  window.dispatchEvent(new CustomEvent("admin:toast", { detail: { text, tone } }));
}

export function ToastHost() {
  const [items, setItems] = useState<ToastMsg[]>([]);

  useEffect(() => {
    let id = 0;
    const on = (e: Event) => {
      const { text, tone } = (e as CustomEvent<Omit<ToastMsg, "id">>).detail;
      const item = { id: ++id, text, tone };
      setItems((xs) => [...xs, item]);
      window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== item.id)), tone === "error" ? 7000 : 3200);
    };
    window.addEventListener("admin:toast", on);
    return () => window.removeEventListener("admin:toast", on);
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[200] flex flex-col gap-2" role="status" aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto max-w-sm border-2 px-4 py-3 font-mono text-xs uppercase tracking-[0.1em] shadow-[6px_6px_0_0_#000] ${
            t.tone === "ok"
              ? "border-voltage-yellow bg-voltage-yellow text-void"
              : "border-signal-red bg-signal-red text-paper"
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto bg-void/85 p-4 pt-[6vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full border-2 border-paper/20 bg-carbon shadow-[10px_10px_0_0_#000] ${wide ? "max-w-5xl" : "max-w-lg"}`}
      >
        <div className="flex items-center justify-between border-b-2 border-paper/10 px-5 py-3">
          <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-voltage-yellow">{title}</h2>
          <Button tone="quiet" size="sm" onClick={onClose} aria-label="Close">
            CLOSE ✕
          </Button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
