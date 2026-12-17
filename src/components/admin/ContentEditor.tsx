"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import type { Content } from "@/lib/content-types";
import { resetToShippedAction, restoreBackupAction } from "@/app/admin/actions";
import { FieldNode } from "./FieldTree";
import { SaveBar } from "./SaveBar";
import { useContentDraft } from "./useContentDraft";
import { Button, Modal, PageHeader, formatDate, humanize, toast } from "./ui";

type Json = Parameters<typeof FieldNode>[0]["value"];

const TABS = [
  {
    id: "home", label: "Home", keys: ["home"], view: "/",
    blurb: "The home page, top to bottom: hero, three picked projects, pricing heading, numbers, testimonial and the closing button. The problem cards and the scrolling video section are switched off under Show; tick them to bring them back.",
  },
  {
    id: "website", label: "Website prices & offer", keys: ["website"], view: "/websites#pricing",
    blurb: "Your website prices and selling points. One edit here updates Home, /websites, /book and the band on the video page. The browser-mock screenshot lives here too.",
  },
  {
    id: "websites", label: "Websites page", keys: ["websites"], view: "/websites",
    blurb: "Everything on /websites except the prices: intro, what every build includes, the process, timeline, questions and closing button.",
  },
  {
    id: "landing", label: "Quote page (/book)", keys: ["landing"], view: "/book",
    blurb: "The landing page you send ads to, top to bottom: headline with the quote form, prices, steps, what you get, client quote, three questions. The problems list, benefit cards and profit calculator are switched off; each has a Show switch. Prices come from Website prices & offer; the questions from Websites page.",
  },
  {
    id: "work", label: "Work & case studies", keys: ["work"], view: "/work",
    blurb: "Case studies on /work and the four shown on the home page. Videos for each are set under Videos.",
  },
  {
    id: "services", label: "Video retainers", keys: ["services"], view: "/services",
    blurb: "The video page (/services): process, monthly retainer prices, what a session includes.",
  },
  {
    id: "studio", label: "Studio", keys: ["studio"], view: "/studio",
    blurb: "The /studio page. Team members are easier to edit under Team.",
  },
  {
    id: "contact", label: "Contact form", keys: ["contact"], view: "/contact",
    blurb: "The /contact page: heading, dropdown options and the message shown after sending.",
  },
  {
    id: "site", label: "Site-wide", keys: ["site", "nav", "ticker", "footer"], view: "/",
    blurb: "Business details, domain, menu links, the red nav button, ticker words, link-preview headline and footer.",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function ContentEditor({
  initial,
  initialTab,
  backups,
}: {
  initial: Content;
  initialTab?: string;
  backups: { name: string; createdAt: string }[];
}) {
  const { draft, update, save, discard, dirty, pending, errors } = useContentDraft(initial);
  const [tab, setTab] = useState<TabId>(
    (TABS.find((t) => t.id === initialTab)?.id ?? "home") as TabId
  );
  const urlTab = useSearchParams().get("tab");
  useEffect(() => {
    const t = TABS.find((x) => x.id === urlTab);
    if (t) {
      setTab(t.id as TabId);
      setQuery("");
    }
  }, [urlTab]);
  const [query, setQuery] = useState("");
  const [showBackups, setShowBackups] = useState(false);
  const [restoring, startRestore] = useTransition();

  const active = TABS.find((t) => t.id === tab)!;
  const data = draft as unknown as Record<string, Json>;

  /**
   * Search: every top-level group (across all tabs) whose text contains the
   * query. Lets people find "that sentence on the services page" without
   * knowing where it lives.
   */
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return null;
    const hits: { tab: (typeof TABS)[number]; path: string[]; value: Json; label: string }[] = [];
    for (const t of TABS) {
      for (const key of t.keys) {
        const section = data[key];
        const groups: [string[], Json][] =
          section && typeof section === "object" && !Array.isArray(section)
            ? Object.entries(section).map(([k, v]) => [[key, k], v])
            : [[[key], section]];
        for (const [path, v] of groups) {
          if (JSON.stringify(v).toLowerCase().includes(q)) {
            hits.push({ tab: t, path, value: v, label: path.map(humanize).join(" › ") });
          }
        }
      }
    }
    return hits;
  }, [query, data]);

  const resetToShipped = () => {
    if (
      !confirm(
        "Replace everything on the site with the wording that ships with the latest version?\n\nYour current copy is snapshotted first, so you can undo this from History."
      )
    )
      return;
    startRestore(async () => {
      const res = await resetToShippedAction();
      if (res.ok) {
        toast("Reset — the site is back to the shipped wording");
        setShowBackups(false);
        window.location.reload();
      } else {
        toast(res.errors[0] ?? "Reset failed", "error");
      }
    });
  };

  const restore = (name: string) => {
    if (dirty && !confirm("You have unsaved edits. Restoring will throw them away. Continue?")) return;
    startRestore(async () => {
      const res = await restoreBackupAction(name);
      if (res.ok) {
        toast("Restored — the site is back to that version");
        setShowBackups(false);
        // A full reload so the editor starts from the restored version.
        window.location.reload();
      } else {
        toast(res.errors[0] ?? "Restore failed", "error");
      }
    });
  };

  return (
    <div>
      <PageHeader
        title="Site copy"
        sub="Every word on the site. Edit, then Save & Publish — changes go live immediately. A backup is taken before every save."
        actions={
          <>
            <Button tone="quiet" onClick={() => setShowBackups(true)}>
              HISTORY ({backups.length})
            </Button>
            <a
              href="/api/admin/content"
              className="border-2 border-transparent px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-paper/60 hover:text-voltage-yellow"
            >
              DOWNLOAD JSON
            </a>
            <a
              href={active.view}
              target="_blank"
              rel="noreferrer"
              className="border-2 border-paper/30 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-paper hover:border-voltage-yellow hover:text-voltage-yellow"
            >
              VIEW PAGE ↗
            </a>
          </>
        }
      />

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <nav className="flex flex-wrap gap-1" aria-label="Content sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setQuery("");
                window.history.replaceState(null, "", `?tab=${t.id}`);
              }}
              aria-current={tab === t.id && !results ? "page" : undefined}
              className={`border-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                tab === t.id && !results
                  ? "border-voltage-yellow bg-voltage-yellow text-void"
                  : "border-paper/15 text-paper/60 hover:border-paper/40 hover:text-paper"
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find text anywhere on the site…"
          className="w-full border-2 border-paper/15 bg-void px-3 py-2 text-sm text-paper outline-none placeholder:text-paper/30 focus:border-voltage-yellow lg:w-80"
        />
      </div>

      {!results && <p className="mb-5 max-w-3xl text-sm text-paper/55">{active.blurb}</p>}

      {results ? (
        <div className="flex flex-col gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/40">
            {results.length} {results.length === 1 ? "match" : "matches"} for “{query}”
          </p>
          {results.map((r) => (
            <div key={r.path.join(".")}>
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.12em] text-voltage-yellow">{r.tab.label}</p>
              <FieldNode k={r.path[r.path.length - 1]} value={r.value} path={r.path} onChange={update} depth={1} />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {active.keys.map((key) => {
            const section = data[key];
            // A single top-level object: show its groups directly.
            if (section && typeof section === "object" && !Array.isArray(section) && active.keys.length === 1) {
              return Object.entries(section).map(([k, v]) => (
                <FieldNode key={k} k={k} value={v} path={[key, k]} onChange={update} depth={1} />
              ));
            }
            return <FieldNode key={key} k={key} value={section} path={[key]} onChange={update} depth={1} />;
          })}
        </div>
      )}

      <SaveBar dirty={dirty} pending={pending} errors={errors} onSave={save} onDiscard={discard} />

      <Modal open={showBackups} onClose={() => setShowBackups(false)} title="SAVE HISTORY">
        <p className="mb-4 text-sm text-paper/60">
          A snapshot is kept before every save (last 30). Restoring one publishes it immediately — and the current
          version is snapshotted first, so a restore can be undone too.
        </p>
        <div className="mb-5 border-[2px] border-paper/15 bg-void p-4">
          <p className="mb-1 font-mono text-[11px] uppercase tracking-[0.12em] text-voltage-yellow">
            START FROM THE SHIPPED COPY
          </p>
          <p className="mb-3 text-sm text-paper/55">
            Your saved copy always wins over the code, so a new version&rsquo;s wording will not appear on its own.
            This puts it back — and the current version is snapshotted first, so it can be undone.
          </p>
          <Button size="sm" tone="quiet" disabled={restoring} onClick={resetToShipped}>
            RESET TO SHIPPED COPY
          </Button>
        </div>

        {backups.length === 0 ? (
          <p className="py-8 text-center font-mono text-xs text-paper/40">NO SAVES YET</p>
        ) : (
          <ul className="flex max-h-[50vh] flex-col gap-1.5 overflow-y-auto">
            {backups.map((b) => (
              <li key={b.name} className="flex items-center justify-between gap-3 border-2 border-paper/10 bg-void px-3 py-2">
                <span className="text-sm text-paper/80">{formatDate(b.createdAt)}</span>
                <Button size="sm" tone="ghost" disabled={restoring} onClick={() => restore(b.name)}>
                  RESTORE
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Modal>

    </div>
  );
}
