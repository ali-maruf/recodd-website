"use client";

import type { Content } from "@/lib/content-types";
import { MediaInput } from "./MediaInput";
import { SaveBar } from "./SaveBar";
import { useContentDraft } from "./useContentDraft";
import { Button, Label, PageHeader, Panel, inputClass } from "./ui";

const BLANK = { name: "", role: "", line: "", photo: "" };

/**
 * The crew, all in one place: portrait, name, role, the one-liner, and the
 * order they appear on the Studio page. Previously the photo lived here and
 * everything else was buried in the Site copy tree.
 */
export default function TeamEditor({ initial }: { initial: Content }) {
  const { draft, update, save, discard, dirty, pending, errors } = useContentDraft(initial);
  const team = draft.studio.team;
  const setTeam = (next: typeof team) => update(["studio", "team"], next);

  const move = (i: number, by: number) => {
    const next = [...team];
    const [row] = next.splice(i, 1);
    next.splice(i + by, 0, row);
    setTeam(next);
  };

  const hidden = team.filter((m) => !m.name.trim() || m.name.startsWith("TODO")).length;

  return (
    <div>
      <PageHeader
        title="Team"
        sub={
          <>
            Everyone on the Studio page, in the order they appear. Drag isn&rsquo;t needed — use the arrows.
            Anyone without a name stays hidden from the public site.
          </>
        }
        actions={
          <a
            href="/studio"
            target="_blank"
            rel="noreferrer"
            className="border-2 border-paper/30 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-paper hover:border-voltage-yellow hover:text-voltage-yellow"
          >
            VIEW STUDIO PAGE ↗
          </a>
        }
      />

      {hidden > 0 && (
        <p className="mb-6 border-2 border-voltage-yellow/40 bg-voltage-yellow/10 px-4 py-3 text-sm text-voltage-yellow">
          {hidden} {hidden === 1 ? "card is" : "cards are"} unnamed, so {hidden === 1 ? "it is" : "they are"} hidden
          on the public site. Name {hidden === 1 ? "it" : "them"} or remove {hidden === 1 ? "it" : "them"}.
        </p>
      )}

      <div className="flex flex-col gap-4">
        {team.map((m, i) => (
          <Panel key={i} className="p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-voltage-yellow">
                {String(i + 1).padStart(2, "0")} · {m.name.trim() || "Unnamed"}
              </span>
              <span className="flex gap-1">
                <Button size="sm" tone="quiet" disabled={i === 0} aria-label="Move up" onClick={() => move(i, -1)}>
                  ↑ UP
                </Button>
                <Button
                  size="sm"
                  tone="quiet"
                  disabled={i === team.length - 1}
                  aria-label="Move down"
                  onClick={() => move(i, 1)}
                >
                  ↓ DOWN
                </Button>
                <Button
                  size="sm"
                  tone="quiet"
                  className="hover:!text-signal-red"
                  aria-label="Remove"
                  onClick={() =>
                    confirm(`Remove ${m.name.trim() || "this person"} from the team?`) &&
                    setTeam(team.filter((_, j) => j !== i))
                  }
                >
                  ✕ REMOVE
                </Button>
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-[14rem_1fr]">
              <MediaInput
                label="Portrait"
                kind="image"
                value={m.photo}
                onChange={(v) => update(["studio", "team", i, "photo"], v)}
                hint="Upright photo, full colour"
              />

              <div className="flex flex-col gap-4">
                <label className="block">
                  <Label>Name</Label>
                  <input
                    className={inputClass}
                    value={m.name}
                    placeholder="Jordan Reyes"
                    onChange={(e) => update(["studio", "team", i, "name"], e.target.value)}
                  />
                </label>
                <label className="block">
                  <Label hint="Shown under the name">Role</Label>
                  <input
                    className={inputClass}
                    value={m.role}
                    placeholder="Director of photography"
                    onChange={(e) => update(["studio", "team", i, "role"], e.target.value)}
                  />
                </label>
                <label className="block">
                  <Label hint="One line">What they do</Label>
                  <textarea
                    className={`${inputClass} min-h-[4.5rem]`}
                    value={m.line}
                    placeholder="Lenses, lighting, movement. Never shoots flat."
                    onChange={(e) => update(["studio", "team", i, "line"], e.target.value)}
                  />
                </label>
              </div>
            </div>
          </Panel>
        ))}
      </div>

      <Button tone="ghost" className="mt-5" onClick={() => setTeam([...team, { ...BLANK }])}>
        + ADD TEAM MEMBER
      </Button>

      <SaveBar dirty={dirty} pending={pending} errors={errors} onSave={save} onDiscard={discard} />
    </div>
  );
}
