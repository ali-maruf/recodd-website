"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteLeadAction, saveLeadNotesAction, setLeadStatusAction } from "@/app/admin/actions";
import type { LeadStatus, Submission } from "@/lib/submissions";
import { Button, Label, PageHeader, formatDate, inputClass, timeAgo, toast } from "./ui";

const STATUS: Record<LeadStatus, { label: string; cls: string }> = {
  new: { label: "NEW", cls: "bg-signal-red text-paper" },
  contacted: { label: "CONTACTED", cls: "bg-voltage-yellow text-void" },
  won: { label: "WON", cls: "bg-paper text-void" },
  lost: { label: "LOST", cls: "border border-paper/25 text-paper/45" },
};

const FILTERS: ("all" | LeadStatus)[] = ["all", "new", "contacted", "won", "lost"];

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/40">{label}</dt>
      <dd className="mt-1 break-words text-sm text-paper/85">{children || <span className="text-paper/30">—</span>}</dd>
    </div>
  );
}

function webHref(web: string) {
  if (web.startsWith("@")) return `https://instagram.com/${web.slice(1)}`;
  return /^https?:\/\//.test(web) ? web : `https://${web}`;
}

function LeadRow({ lead }: { lead: Submission }) {
  const router = useRouter();
  const [open, setOpen] = useState(lead.status === "new");
  const [notes, setNotes] = useState(lead.notes);
  const [pending, start] = useTransition();

  const setStatus = (status: LeadStatus) =>
    start(async () => {
      const res = await setLeadStatusAction(lead.id, status);
      if (res.ok) {
        toast(`Marked ${status}`);
        router.refresh();
      } else toast("Couldn't update", "error");
    });

  const saveNotes = () =>
    start(async () => {
      const res = await saveLeadNotesAction(lead.id, notes);
      toast(res.ok ? "Notes saved" : "Couldn't save notes", res.ok ? "ok" : "error");
      router.refresh();
    });

  const remove = () => {
    if (!confirm(`Delete the enquiry from ${lead.name} (${lead.business})? This can't be undone.`)) return;
    start(async () => {
      const res = await deleteLeadAction(lead.id);
      toast(res.ok ? "Deleted" : "Couldn't delete", res.ok ? "ok" : "error");
      router.refresh();
    });
  };

  const subject = encodeURIComponent(`Re: your enquiry — ${lead.business}`);

  return (
    <li className={`border-2 bg-carbon ${lead.status === "new" ? "border-signal-red/50" : "border-paper/10"}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-3 text-left md:grid-cols-[6.5rem_1.2fr_1fr_1fr_8rem]"
      >
        <span className={`w-fit px-2 py-0.5 font-mono text-[9px] tracking-[0.12em] ${STATUS[lead.status].cls}`}>
          {STATUS[lead.status].label}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm text-paper">{lead.business}</span>
          <span className="block truncate text-xs text-paper/45">{lead.name}</span>
        </span>
        <span className="hidden truncate text-xs text-paper/60 md:block">{lead.need || "—"}</span>
        <span className="hidden truncate text-xs text-paper/60 md:block">{lead.budget}</span>
        <span className="text-right font-mono text-[10px] text-paper/40" title={formatDate(lead.createdAt)}>
          {timeAgo(lead.createdAt)}
        </span>
      </button>

      {open && (
        <div className="border-t-2 border-paper/5 px-4 py-5">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Detail label="Email">
              {lead.email && (
                <a href={`mailto:${lead.email}?subject=${subject}`} className="text-voltage-yellow underline">
                  {lead.email}
                </a>
              )}
            </Detail>
            <Detail label="Phone">
              {lead.phone && (
                <a href={`tel:${lead.phone.replace(/\s/g, "")}`} className="text-voltage-yellow underline">
                  {lead.phone}
                </a>
              )}
            </Detail>
            <Detail label="Website / Instagram">
              {lead.web && (
                <a href={webHref(lead.web)} target="_blank" rel="noreferrer noopener" className="text-voltage-yellow underline">
                  {lead.web} ↗
                </a>
              )}
            </Detail>
            <Detail label="Location">
              {lead.suburb}
              {lead.state && `, ${lead.state}`}
            </Detail>
            <Detail label="Industry">{lead.industry}</Detail>
            <Detail label="Needs">{lead.need}</Detail>
            <Detail label="Monthly budget">{lead.budget}</Detail>
            <Detail label="Received">{formatDate(lead.createdAt)} AEST</Detail>
          </dl>

          <div className="mt-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/40">What they want to promote</p>
            <p className="mt-2 whitespace-pre-wrap border-l-2 border-voltage-yellow pl-4 text-sm leading-relaxed text-paper/85">
              {lead.promote}
            </p>
          </div>

          <div className="mt-5">
            <Label hint="Only visible here">Internal notes</Label>
            <textarea
              className={`${inputClass} min-h-[4.5rem]`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Called Tue, sending quote Thu…"
            />
            {notes !== lead.notes && (
              <Button size="sm" tone="primary" className="mt-2" disabled={pending} onClick={saveNotes}>
                SAVE NOTES
              </Button>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t-2 border-paper/5 pt-4">
            <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/40">Mark as</span>
            {(Object.keys(STATUS) as LeadStatus[]).map((s) => (
              <Button
                key={s}
                size="sm"
                tone={lead.status === s ? "primary" : "ghost"}
                disabled={pending || lead.status === s}
                onClick={() => setStatus(s)}
              >
                {STATUS[s].label}
              </Button>
            ))}
            <span className="flex-1" />
            {lead.email && (
              <a
                href={`mailto:${lead.email}?subject=${subject}`}
                className="border-2 border-voltage-yellow px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-voltage-yellow hover:bg-voltage-yellow hover:text-void"
              >
                REPLY BY EMAIL
              </a>
            )}
            <Button size="sm" tone="danger" disabled={pending} onClick={remove}>
              DELETE
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

export default function LeadsTable({ leads }: { leads: Submission[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: leads.length };
    for (const l of leads) c[l.status] = (c[l.status] ?? 0) + 1;
    return c;
  }, [leads]);

  const shown = leads.filter((l) => {
    if (filter !== "all" && l.status !== filter) return false;
    if (!query) return true;
    return Object.values(l).join(" ").toLowerCase().includes(query.toLowerCase());
  });

  return (
    <div>
      <PageHeader
        title="Leads"
        sub="Everyone who has filled in the contact form, newest first. New enquiries open automatically."
        actions={
          <a
            href="/api/admin/leads"
            className="border-2 border-paper/30 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-paper hover:border-voltage-yellow hover:text-voltage-yellow"
          >
            EXPORT CSV
          </a>
        }
      />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`border-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                filter === f ? "border-voltage-yellow bg-voltage-yellow text-void" : "border-paper/15 text-paper/60 hover:text-paper"
              }`}
            >
              {f} <span className="opacity-60">{counts[f] ?? 0}</span>
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, business, suburb…"
          className="w-full border-2 border-paper/15 bg-void px-3 py-2 text-sm text-paper outline-none placeholder:text-paper/30 focus:border-voltage-yellow md:w-72"
        />
      </div>

      {leads.length === 0 ? (
        <div className="border-2 border-dashed border-paper/15 px-6 py-20 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-paper/50">No enquiries yet</p>
          <p className="mt-2 text-sm text-paper/35">When someone submits the form on /contact, they appear here instantly.</p>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-12 text-center font-mono text-xs uppercase text-paper/40">Nothing matches</p>
      ) : (
        <>
          <div className="mb-2 hidden grid-cols-[6.5rem_1.2fr_1fr_1fr_8rem] gap-4 px-4 font-mono text-[9px] uppercase tracking-[0.14em] text-paper/30 md:grid">
            <span>Status</span>
            <span>Business</span>
            <span>Needs</span>
            <span>Budget</span>
            <span className="text-right">Received</span>
          </div>
          <ul className="flex flex-col gap-2">
            {shown.map((l) => (
              <LeadRow key={l.id} lead={l} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
