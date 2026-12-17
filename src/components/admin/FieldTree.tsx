"use client";

import { memo, useState, type ReactNode } from "react";
import seed from "@content/content.json";
import { MediaInput } from "./MediaInput";
import { ReelEditor, type ReelValue } from "./ReelEditor";
import { getAt, type Path } from "./useContentDraft";
import { Button, Label, humanize, inputClass } from "./ui";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type OnChange = (path: Path, value: unknown) => void;

const isObj = (v: unknown): v is Record<string, Json> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Keys that are notes for developers, not copy. */
const HIDDEN = new Set(["note"]);

const HINTS: Record<string, string> = {
  href: "A page, e.g. /contact",
  slug: "The URL: /work/<slug>. Lowercase and dashes only.",
  niche: "Must match one of the Work filters",
  format: "compact → 12.4M · plain → 640",
  flag: "Badge text. Leave empty for none.",
  suffix: "Shown after the number, e.g. + or %",
  scene: "HUD scene number",
  period: "e.g. /MO or ONCE",
  pattern: "Use {n} for the frame number",
};

/**
 * Labels and hints for one specific field, where the generic key name
 * would mislead — e.g. `url` is the site's domain in Site-wide but the
 * fake address bar on the browser mock under Website prices. Keyed by the
 * dotted path with list indexes dropped.
 */
const PATH_LABELS: Record<string, { label?: string; hint?: string }> = {
  "home.hero.trust": { label: "Trust points", hint: "The four short facts under the hero buttons" },
  "home.hero.eyebrow": { hint: "The red-dot line above the headline" },
  "home.hero.secondaryCta.href": { hint: "#pricing jumps to the prices further down" },
  "services.pricing": { label: "Pricing", hint: "The three video plans. Hidden while Show is off; video is not on sale yet" },
  "services.faqWhenOnSale": { label: "Questions held back", hint: "Not shown. Move these into Questions when video goes on sale" },
  "services.cta": { label: "Closing block", hint: "The red block at the foot of the Video page" },
  "home.workPicks": { label: "Work picks", hint: "The three projects shown on the home page, by their web address name (e.g. dhakahype), in order" },
  "home.services": { label: "What we build" },
  "home.pricing": { label: "Pricing section", hint: "Prices themselves: Website prices & offer tab" },
  "home.pricing.link": { label: "Link text", hint: "Links to /websites" },
  "home.oneShoot": { label: "Video section (also: video)" },
  "home.cta": { label: "Closing call to action" },
  "website.tiers": { label: "Price cards", hint: "Shown on Home, /websites and /book" },
  "website.tiers.period": { hint: "ONCE = one-off · /MO = per month" },
  "website.tiers.cta": { label: "Button text" },
  "website.points": { label: "Four selling points", hint: "Home page web design section" },
  "website.bundle": { label: "Bundle offer line" },
  "website.mock": { label: "Browser mock", hint: "The browser window on Home and /book" },
  "website.mock.url": { label: "Address in the browser bar", hint: "Text only, e.g. yourclient.com.au" },
  "website.mock.image": { label: "Screenshot", hint: "A site you built. Replaces the placeholder layout" },
  "website.mock.label": { label: "Screenshot description", hint: "For screen readers, e.g. Paragraph Coffee homepage" },
  "websites.intro": { label: "Intro blocks" },
  "websites.included": { label: "What every build includes" },
  "websites.process": { label: "Process (yellow section)" },
  "websites.timeline": { label: "Timeline note" },
  "websites.faq": { label: "Questions", hint: "First five also appear on /book" },
  "websites.cta": { label: "Closing call to action" },
  "landing.hero": { label: "Top of the page" },
  "landing.hero.trust": { label: "Trust points", hint: "The four short facts under the buttons" },
  "landing.problem": { label: "Problems section", hint: "Off unless Show is ticked" },
  "landing.problem.items": { label: "Problems (list)" },
  "landing.problem.closer": { label: "Closing line" },
  "landing.gains": { label: "How a website makes money", hint: "The six benefit cards. Off unless Show is ticked" },
  "landing.gains.items": { label: "Benefit cards" },
  "landing.calculator": { label: "Profit calculator", hint: "Prices against the flagged price card (Full Site)" },
  "landing.calculator.spendLabel": { label: "First slider label" },
  "landing.calculator.spendDefault": { label: "First slider starts at ($)", hint: "Between 10 and 1000" },
  "landing.calculator.customersLabel": { label: "Second slider label" },
  "landing.calculator.customersDefault": { label: "Second slider starts at", hint: "Between 1 and 30" },
  "landing.calculator.resultLabel": { label: "Result label" },
  "landing.calculator.paybackLabel": { label: "Payback wording", hint: "Shown after the build name, e.g. “A full site pays for itself in”" },
  "landing.calculator.note": { label: "Small print" },
  "landing.value": { label: "What you get" },
  "landing.steps": { label: "How it works" },
  "landing.pricing": { label: "Pricing heading", hint: "Prices themselves: Website prices & offer tab" },
  "landing.proof": { label: "Client quote", hint: "Hidden until you add a real quote" },
  "landing.proof.person": { label: "Name", hint: "e.g. Sam, owner" },
  "landing.faq": { label: "Questions heading", hint: "The questions themselves: Websites page → Questions (the second, third and fourth)" },
  "landing.cta": { label: "Closing section", hint: "Bottom of the page; its button jumps back up to the form" },
  "landing.areaLabel": { label: "Service area label", hint: "Next to your service area, in the closing section" },
  "landing.form": { label: "Quote form" },
  "landing.form.needs": { label: "“What do you need?” options" },
  "landing.form.budgets": { label: "Budget options" },
  "landing.form.success": { label: "Message after sending" },
  "site.navCta": { label: "Red nav button", hint: "Top right on every page" },
  "site.cardHeadline": { label: "Link preview headline", hint: "Big text when the site is shared on socials" },
  "site.tagline": { hint: "Brand slogan" },
  nav: { label: "Menu links" },
  ticker: { label: "Scrolling ticker words" },
};

const pathKey = (path: Path) => path.filter((p) => typeof p === "string").join(".");

/** A reel is any object carrying video source fields. */
function isReel(v: unknown): v is ReelValue {
  return isObj(v) && "src" in v && "youtubeUrl" in v && "poster" in v;
}

function mediaKindFor(key: string): "image" | "video" | "captions" | null {
  if (key === "poster" || key === "photo" || key === "image") return "image";
  if (key === "captions") return "captions";
  return null;
}

/** Title for a collapsed list item: the first field that names it. */
function itemTitle(v: Json, i: number): string {
  if (typeof v === "string") return v || `Item ${i + 1}`;
  if (!isObj(v)) return `Item ${i + 1}`;
  for (const k of ["client", "name", "title", "q", "label", "h", "cat", "caption"]) {
    const s = v[k];
    if (typeof s === "string" && s.trim()) {
      const lead = typeof v.step === "string" ? `${v.step} · ` : typeof v.code === "string" && k !== "code" ? `${v.code} · ` : "";
      return lead + s;
    }
  }
  return `Item ${i + 1}`;
}

/** A blank copy of the seed's shape, for "Add item". */
function blank(t: Json): Json {
  if (Array.isArray(t)) return [];
  if (isObj(t)) return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, blank(v)]));
  if (typeof t === "number") return 0;
  if (typeof t === "boolean") return false;
  if (t === null) return null;
  return "";
}

/** Seed template for a list's items: same path, every index replaced by 0. */
function templateFor(listPath: Path): Json | undefined {
  const seedPath = listPath.map((p) => (typeof p === "number" ? 0 : p));
  const arr = getAt(seed, seedPath);
  return Array.isArray(arr) ? (arr[0] as Json) : undefined;
}

/* ------------------------------------------------------------------ */

function TextField({ label, value, path, onChange, hint }: { label: string; value: string; path: Path; onChange: OnChange; hint?: string }) {
  const long = value.length > 64 || value.includes("\n");
  return (
    <label className="block">
      <Label hint={hint}>{label}</Label>
      {long ? (
        <textarea
          className={`${inputClass} min-h-[5.5rem] resize-y leading-relaxed`}
          rows={Math.min(8, Math.ceil(value.length / 70) + 1)}
          value={value}
          onChange={(e) => onChange(path, e.target.value)}
        />
      ) : (
        <input className={inputClass} value={value} onChange={(e) => onChange(path, e.target.value)} />
      )}
    </label>
  );
}

function StringList({ label, value, path, onChange, hint }: { label: string; value: string[]; path: Path; onChange: OnChange; hint?: string }) {
  const move = (i: number, d: number) => {
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(path, next);
  };
  return (
    <div>
      <Label hint={`${value.length} items${hint ? ` · ${hint}` : ""}`}>{label}</Label>
      <ul className="flex flex-col gap-1.5">
        {value.map((s, i) => (
          <li key={i} className="flex gap-1.5">
            <input
              className={inputClass}
              value={s}
              onChange={(e) => onChange(path, value.map((x, j) => (j === i ? e.target.value : x)))}
            />
            <Button size="sm" tone="quiet" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</Button>
            <Button size="sm" tone="quiet" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</Button>
            <Button size="sm" tone="quiet" onClick={() => onChange(path, value.filter((_, j) => j !== i))} aria-label="Remove">✕</Button>
          </li>
        ))}
      </ul>
      <Button size="sm" tone="ghost" className="mt-2" onClick={() => onChange(path, [...value, ""])}>
        + ADD
      </Button>
    </div>
  );
}

function Collapsible({
  title,
  children,
  defaultOpen,
  actions,
  depth,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen: boolean;
  actions?: ReactNode;
  depth: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`border-2 ${depth <= 1 ? "border-paper/10 bg-carbon" : "border-paper/10 bg-void/50"}`}>
      <div className="flex items-center gap-2 pr-2">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left"
        >
          <span className="font-mono text-xs text-voltage-yellow">{open ? "−" : "+"}</span>
          <span className={`truncate ${depth <= 1 ? "font-mono text-xs uppercase tracking-[0.14em] text-paper" : "text-sm text-paper/85"}`}>
            {title}
          </span>
        </button>
        {actions}
      </div>
      {open && <div className="flex flex-col gap-5 border-t-2 border-paper/5 px-4 py-5">{children}</div>}
    </div>
  );
}

function ObjectList({ label, value, path, onChange, depth, hint }: { label: string; value: Json[]; path: Path; onChange: OnChange; depth: number; hint?: string }) {
  const template = templateFor(path);
  const move = (i: number, d: number) => {
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(path, next);
  };
  return (
    <div>
      <Label hint={`${value.length} items${hint ? ` · ${hint}` : ""}`}>{label}</Label>
      <div className="flex flex-col gap-2">
        {value.map((item, i) => (
          <Collapsible
            key={i}
            depth={depth + 1}
            defaultOpen={false}
            title={
              <>
                <span className="mr-2 font-mono text-[10px] text-paper/30">{String(i + 1).padStart(2, "0")}</span>
                {itemTitle(item, i)}
              </>
            }
            actions={
              <span className="flex shrink-0 gap-0.5">
                <Button size="sm" tone="quiet" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</Button>
                <Button size="sm" tone="quiet" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</Button>
                <Button
                  size="sm"
                  tone="quiet"
                  onClick={() => onChange(path, [...value.slice(0, i + 1), structuredClone(item), ...value.slice(i + 1)])}
                  aria-label="Duplicate"
                  title="Duplicate"
                >
                  ⧉
                </Button>
                <Button
                  size="sm"
                  tone="quiet"
                  onClick={() => {
                    if (confirm(`Remove “${itemTitle(item, i)}”? You can undo by discarding before you save.`)) {
                      onChange(path, value.filter((_, j) => j !== i));
                    }
                  }}
                  aria-label="Remove"
                  title="Remove"
                >
                  ✕
                </Button>
              </span>
            }
          >
            <FieldNode k="" value={item} path={[...path, i]} onChange={onChange} depth={depth + 1} bare />
          </Collapsible>
        ))}
      </div>
      {template !== undefined && (
        <Button size="sm" tone="ghost" className="mt-2" onClick={() => onChange(path, [...value, blank(template)])}>
          + ADD {humanize(String(path[path.length - 1])).replace(/s$/, "").toUpperCase()}
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

export const FieldNode = memo(function FieldNode({
  k,
  value,
  path,
  onChange,
  depth,
  bare = false,
}: {
  k: string;
  value: Json;
  path: Path;
  onChange: OnChange;
  depth: number;
  /** Render an object's fields without its own collapsible wrapper. */
  bare?: boolean;
}) {
  if (HIDDEN.has(k)) return null;
  const custom = PATH_LABELS[pathKey(path)];
  const label = custom?.label ?? humanize(k);
  const hint = custom?.hint ?? HINTS[k];

  if (isReel(value)) {
    return <ReelEditor title={k === "reel" ? "Hero showreel" : label} value={value} onChange={(v) => onChange(path, v)} />;
  }

  if (typeof value === "string") {
    const media = mediaKindFor(k);
    if (media) return <MediaInput label={label} kind={media} value={value} onChange={(v) => onChange(path, v)} />;
    return <TextField label={label} value={value} path={path} onChange={onChange} hint={hint} />;
  }

  if (value === null) {
    return (
      <label className="block">
        <Label hint={hint}>{label}</Label>
        <input className={inputClass} value="" placeholder="(none)" onChange={(e) => onChange(path, e.target.value || null)} />
      </label>
    );
  }

  if (typeof value === "number") {
    return (
      <label className="block">
        <Label hint={hint}>{label}</Label>
        <input
          type="number"
          className={`${inputClass} tnum`}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(path, e.target.value === "" ? 0 : Number(e.target.value))}
        />
      </label>
    );
  }

  if (typeof value === "boolean") {
    return (
      <label className="flex items-center gap-3">
        <input type="checkbox" checked={value} onChange={(e) => onChange(path, e.target.checked)} className="h-4 w-4 accent-[#FFE800]" />
        <span className="text-sm text-paper/80">{label}</span>
      </label>
    );
  }

  if (Array.isArray(value)) {
    const primitive = value.every((x) => typeof x === "string") && typeof templateFor(path) !== "object";
    return primitive ? (
      <StringList label={label} value={value as string[]} path={path} onChange={onChange} hint={hint} />
    ) : (
      <ObjectList label={label} value={value} path={path} onChange={onChange} depth={depth} hint={hint} />
    );
  }

  // Object. Flat fields first in a grid, nested groups after, full width.
  const entries = Object.entries(value).filter(([key]) => !HIDDEN.has(key));
  const simple = entries.filter(([, v]) => typeof v !== "object" || v === null);
  const complex = entries.filter(([, v]) => typeof v === "object" && v !== null);

  const body = (
    <>
      {hint && !bare && (
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-voltage-yellow/70">{hint}</p>
      )}
      {simple.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {simple.map(([key, v]) => {
            const wide = typeof v === "string" && (v.length > 64 || mediaKindFor(key) !== null);
            return (
              <div key={key} className={wide ? "md:col-span-2" : undefined}>
                <FieldNode k={key} value={v} path={[...path, key]} onChange={onChange} depth={depth + 1} />
              </div>
            );
          })}
        </div>
      )}
      {complex.map(([key, v]) => (
        <FieldNode key={key} k={key} value={v} path={[...path, key]} onChange={onChange} depth={depth + 1} />
      ))}
    </>
  );

  if (bare) return body;
  return (
    <Collapsible title={label} defaultOpen={depth <= 1} depth={depth}>
      {body}
    </Collapsible>
  );
});
