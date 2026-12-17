import Link from "next/link";
import { getContent, getContentUpdatedAt } from "@/lib/content";
import { listMedia } from "@/lib/media";
import { resolveReel } from "@/lib/reel";
import { listSubmissions } from "@/lib/submissions";
import { getReadiness } from "@/lib/readiness";
import { isPublished, projectLabel } from "@/lib/work";

export const metadata = { title: "Dashboard" };

const fmt = new Intl.DateTimeFormat("en-AU", {
  timeZone: "Australia/Sydney",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function Stat({ label, value, href, alert }: { label: string; value: string | number; href: string; alert?: boolean }) {
  return (
    <Link
      href={href}
      className={`group flex flex-col justify-between border-2 p-5 transition-colors ${
        alert ? "border-signal-red bg-signal-red/10 hover:bg-signal-red/20" : "border-paper/10 bg-carbon hover:border-voltage-yellow"
      }`}
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/50">{label}</span>
      <span className={`t-display tnum mt-4 text-5xl ${alert ? "text-signal-red" : "text-paper group-hover:text-voltage-yellow"}`}>
        {value}
      </span>
    </Link>
  );
}

export default async function Dashboard() {
  const [leads, content, media, updated] = await Promise.all([
    listSubmissions(),
    getContent(),
    listMedia(),
    getContentUpdatedAt(),
  ]);

  const newLeads = leads.filter((l) => l.status === "new").length;
  const weekAgo = Date.now() - 7 * 86400_000;
  const thisWeek = leads.filter((l) => new Date(l.createdAt).getTime() > weekAgo).length;

  const published = content.work.projects.filter(isPublished).length;
  const heroEmpty = resolveReel(content.home.hero.reel).kind === "none";

  const todo = await getReadiness();
  const blockers = todo.filter((t) => t.level === "blocker").length;

  return (
    <div>
      <header className="mb-8 border-b-2 border-paper/10 pb-6">
        <h1 className="t-display text-3xl text-paper md:text-4xl">Dashboard</h1>
        <p className="mt-2 text-sm text-paper/55">
          {updated ? `Site copy last saved ${fmt.format(updated)} AEST.` : "Site copy not edited yet."}
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="New leads" value={newLeads} href="/admin/leads" alert={newLeads > 0} />
        <Stat label="Leads this week" value={thisWeek} href="/admin/leads" />
        <Stat label="Work published" value={`${published}/${content.work.projects.length}`} href="/admin/content?tab=work" />
        <Stat label="Media files" value={media.length} href="/admin/media" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="border-2 border-paper/10 bg-carbon">
          <div className="flex items-center justify-between border-b-2 border-paper/5 px-5 py-3">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-paper">Latest enquiries</h2>
            <Link href="/admin/leads" className="font-mono text-[10px] uppercase tracking-[0.12em] text-voltage-yellow">
              ALL LEADS →
            </Link>
          </div>
          {leads.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-paper/40">No enquiries yet.</p>
          ) : (
            <ul>
              {leads.slice(0, 6).map((l) => (
                <li key={l.id} className="border-b-2 border-paper/5 last:border-0">
                  <Link href="/admin/leads" className="flex items-center gap-4 px-5 py-3 hover:bg-void/50">
                    <span
                      className={`h-2 w-2 shrink-0 ${l.status === "new" ? "bg-signal-red" : "bg-paper/20"}`}
                      aria-label={l.status}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-paper">{l.business}</span>
                      <span className="block truncate text-xs text-paper/45">
                        {l.name} · {l.suburb} · {l.need || l.budget}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-paper/35">{fmt.format(new Date(l.createdAt))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border-2 border-paper/10 bg-carbon">
          <h2 className="border-b-2 border-paper/5 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-paper">
            Before launch {blockers > 0 && <span className="text-signal-red">· {blockers} to fix</span>}
          </h2>
          {todo.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-voltage-yellow">All set. Nothing outstanding.</p>
          ) : (
            <ul>
              {todo.map((t) => (
                <li key={t.id} className="border-b-2 border-paper/5 last:border-0">
                  <Link href={t.href} className="flex items-start gap-3 px-5 py-3 text-sm text-paper/80 hover:bg-void/50 hover:text-voltage-yellow">
                    <span className={t.level === "blocker" ? "text-signal-red" : "text-paper/30"}>
                      {t.level === "blocker" ? "●" : "○"}
                    </span>
                    {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* WORK: what is saved, what is public, and a private preview of each. */}
      <section className="mt-6 border-2 border-paper/10 bg-carbon">
        <div className="flex items-center justify-between border-b-2 border-paper/5 px-5 py-3">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-paper">Work &amp; samples</h2>
          <Link href="/admin/content?tab=work" className="font-mono text-[10px] uppercase tracking-[0.12em] text-voltage-yellow">
            ADD OR EDIT →
          </Link>
        </div>
        {content.work.projects.length === 0 ? (
          <p className="px-5 py-8 text-sm text-paper/55">
            Nothing saved yet. Add a project under Site copy → Work, preview it here, then tick Published. Until one is
            published the public Work page shows its holding section and the home page skips the work row.
          </p>
        ) : (
          <ul>
            {content.work.projects.map((p) => (
              <li key={p.slug} className="flex flex-wrap items-center gap-3 border-b-2 border-paper/5 px-5 py-3 last:border-0">
                <span className={`h-2 w-2 shrink-0 ${isPublished(p) ? "bg-voltage-yellow" : "bg-paper/20"}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-paper">{p.client || "Untitled"}</span>
                  <span className="block truncate text-xs text-paper/45">
                    {isPublished(p) ? "Published" : "Hidden"} · {projectLabel(p) || "No label (reads as client work)"}
                  </span>
                </span>
                <Link
                  href={isPublished(p) ? `/work/${p.slug}` : `/work/preview/${p.slug}`}
                  target="_blank"
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-voltage-yellow"
                >
                  {isPublished(p) ? "VIEW LIVE ↗" : "PREVIEW ↗"}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { href: "/admin/videos", title: "Swap a video", sub: "Upload or link YouTube" },
          { href: "/admin/content", title: "Edit wording", sub: "Any page, any sentence" },
          { href: "/admin/media", title: "Upload files", sub: "Drag in footage & stills" },
        ].map((q) => (
          <Link key={q.href} href={q.href} className="border-2 border-paper/10 p-4 transition-colors hover:border-voltage-yellow">
            <span className="block font-mono text-xs uppercase tracking-[0.14em] text-voltage-yellow">{q.title} →</span>
            <span className="mt-1 block text-xs text-paper/45">{q.sub}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
