"use client";

import Link from "next/link";
import type { Content } from "@/lib/content-types";
import { resolveReel } from "@/lib/reel";
import { ReelEditor, type ReelValue } from "./ReelEditor";
import { SaveBar } from "./SaveBar";
import { useContentDraft } from "./useContentDraft";
import { Button, PageHeader, Panel } from "./ui";

const EMPTY_REEL: ReelValue & { caption: string } = {
  muxPlaybackId: "",
  youtubeUrl: "",
  src: "",
  poster: "",
  caption: "",
};

function StatusChip({ reel }: { reel: ReelValue }) {
  const r = resolveReel(reel);
  const map = {
    file: ["UPLOADED", "bg-voltage-yellow text-void"],
    youtube: ["YOUTUBE", "bg-signal-red text-paper"],
    mux: ["MUX", "bg-paper text-void"],
    none: ["EMPTY", "border border-paper/25 text-paper/40"],
  } as const;
  const [text, cls] = map[r.kind];
  return <span className={`px-2 py-0.5 font-mono text-[9px] tracking-[0.12em] ${cls}`}>{text}</span>;
}

/**
 * Every video slot on the site in one place: the hero showreel, each
 * project's reels, and the team portraits. The friendly front door to the
 * same content.json the Site copy editor works on.
 */
export default function VideosEditor({ initial }: { initial: Content }) {
  const { draft, update, save, discard, dirty, pending, errors } = useContentDraft(initial);
  const projects = draft.work.projects;

  const filled = projects.reduce((n, p) => n + p.reels.filter((r) => resolveReel(r).kind !== "none").length, 0);
  const total = projects.reduce((n, p) => n + p.reels.length, 0);

  return (
    <div>
      <PageHeader
        title="Videos"
        sub={
          <>
            Upload a file or paste a YouTube link for any slot. Uploaded files get the full treatment (hover
            previews, the hero shader); YouTube is quickest. {filled}/{total} project reels filled.
          </>
        }
      />

      {/* HERO */}
      <section className="mb-10">
        <h2 className="mb-3 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.14em] text-paper">
          Home page showreel <StatusChip reel={draft.home.hero.reel} />
        </h2>
        <ReelEditor
          title="Hero showreel"
          value={draft.home.hero.reel}
          onChange={(v) => update(["home", "hero", "reel"], v)}
        />
      </section>

      {/* PROJECTS */}
      <section className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-paper">Case study reels</h2>
          <Link
            href="/admin/content?tab=work"
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/50 hover:text-voltage-yellow"
          >
            ADD OR RENAME PROJECTS IN SITE COPY → WORK
          </Link>
        </div>

        <div className="flex flex-col gap-4">
          {projects.map((p, pi) => (
            <Panel key={p.slug + pi} className="p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-voltage-yellow">{p.client || "Untitled project"}</p>
                  <p className="mt-0.5 text-xs text-paper/40">
                    {p.suburb}, {p.state} · {p.niche} · the first reel is the hover preview on cards
                  </p>
                </div>
                <a
                  href={`/work/${p.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/50 hover:text-voltage-yellow"
                >
                  VIEW CASE STUDY ↗
                </a>
              </div>

              <div className="flex flex-col gap-3">
                {p.reels.map((reel, ri) => (
                  <div key={ri}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-paper/50">
                        REEL {ri + 1} {ri === 0 && "· CARD PREVIEW"} <StatusChip reel={reel} />
                      </span>
                      <span className="flex gap-0.5">
                        <Button
                          size="sm"
                          tone="quiet"
                          disabled={ri === 0}
                          aria-label="Move up"
                          onClick={() => {
                            const next = [...p.reels];
                            [next[ri - 1], next[ri]] = [next[ri], next[ri - 1]];
                            update(["work", "projects", pi, "reels"], next);
                          }}
                        >
                          ↑
                        </Button>
                        <Button
                          size="sm"
                          tone="quiet"
                          disabled={ri === p.reels.length - 1}
                          aria-label="Move down"
                          onClick={() => {
                            const next = [...p.reels];
                            [next[ri + 1], next[ri]] = [next[ri], next[ri + 1]];
                            update(["work", "projects", pi, "reels"], next);
                          }}
                        >
                          ↓
                        </Button>
                        <Button
                          size="sm"
                          tone="quiet"
                          aria-label="Remove reel"
                          onClick={() =>
                            confirm("Remove this reel from the project? (The file stays in the media library.)") &&
                            update(
                              ["work", "projects", pi, "reels"],
                              p.reels.filter((_, j) => j !== ri)
                            )
                          }
                        >
                          ✕ REMOVE
                        </Button>
                      </span>
                    </div>
                    <ReelEditor value={reel} onChange={(v) => update(["work", "projects", pi, "reels", ri], v)} />
                  </div>
                ))}
              </div>

              <Button
                size="sm"
                tone="ghost"
                className="mt-3"
                onClick={() => update(["work", "projects", pi, "reels"], [...p.reels, { ...EMPTY_REEL }])}
              >
                + ADD REEL
              </Button>
            </Panel>
          ))}
        </div>
      </section>

      {/* Portraits are edited with names and order on the Team page. */}
      <section>
        <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.14em] text-paper">Team portraits</h2>
        <Panel className="flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="text-sm text-paper/60">
            Portraits live with names, roles and ordering on the Team page.
          </p>
          <Link
            href="/admin/team"
            className="border-2 border-paper/30 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-paper hover:border-voltage-yellow hover:text-voltage-yellow"
          >
            EDIT THE TEAM →
          </Link>
        </Panel>
      </section>

      <SaveBar dirty={dirty} pending={pending} errors={errors} onSave={save} onDiscard={discard} />
    </div>
  );
}
