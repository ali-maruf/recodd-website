"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/admin/actions";
import Wordmark from "@/components/Wordmark";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "▦" },
  { href: "/admin/leads", label: "Leads", icon: "✉", badge: "leads" },
  { href: "/admin/videos", label: "Videos", icon: "▶" },
  { href: "/admin/team", label: "Team", icon: "☺" },
  { href: "/admin/content", label: "Site copy", icon: "¶" },
  { href: "/admin/media", label: "Media library", icon: "▤" },
] as const;

/** Straight into the editor tabs people use most now the site is website-first. */
const PAGES = [
  { tab: "website", label: "Website prices" },
  { tab: "websites", label: "Websites page" },
  { tab: "landing", label: "Quote page (/book)" },
  { tab: "home", label: "Home page" },
] as const;

export default function Sidebar({ newLeads }: { newLeads: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const tab = useSearchParams().get("tab");
  const onPage = pathname.startsWith("/admin/content") && PAGES.some((p) => p.tab === tab);
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : href === "/admin/content" ? pathname.startsWith(href) && !onPage : pathname.startsWith(href);

  return (
    <>
      {/* Mobile bar */}
      <div className="sticky top-0 z-50 flex items-center justify-between border-b-2 border-paper/10 bg-void px-4 py-3 lg:hidden">
        <Wordmark size={0.55} className="text-paper" />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="border-2 border-paper/30 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em]"
        >
          {open ? "CLOSE" : `MENU${newLeads ? ` · ${newLeads}` : ""}`}
        </button>
      </div>

      <aside
        className={`${open ? "block" : "hidden"} fixed inset-0 top-[3.4rem] z-40 flex-col border-r-2 border-paper/10 bg-void lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0`}
      >
        <div className="hidden px-5 pb-6 pt-6 lg:block">
          <Link href="/admin" className="text-paper hover:text-voltage-yellow">
            <Wordmark size={0.62} />
          </Link>
          <p className="mt-4 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-voltage-yellow">
            <span className="rec-dot block h-1.5 w-1.5 bg-signal-red" /> Studio admin
          </p>
        </div>

        <nav className="flex flex-col gap-0.5 px-3 pt-3 lg:pt-0" aria-label="Admin">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 border-l-2 px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "border-voltage-yellow bg-carbon text-paper"
                    : "border-transparent text-paper/60 hover:bg-carbon/60 hover:text-paper"
                }`}
              >
                <span className={`w-4 text-center ${active ? "text-voltage-yellow" : "text-paper/35"}`} aria-hidden="true">
                  {item.icon}
                </span>
                <span className="flex-1">{item.label}</span>
                {"badge" in item && newLeads > 0 && (
                  <span className="bg-signal-red px-1.5 py-0.5 font-mono text-[10px] text-paper" aria-label={`${newLeads} new`}>
                    {newLeads}
                  </span>
                )}
              </Link>
            );
          })}

          <p className="mt-5 px-3 pb-1 font-mono text-[9px] uppercase tracking-[0.16em] text-paper/35">Edit a page</p>
          {PAGES.map((p) => {
            const active = pathname.startsWith("/admin/content") && tab === p.tab;
            return (
              <Link
                key={p.tab}
                href={`/admin/content?tab=${p.tab}`}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 border-l-2 px-3 py-2 text-sm transition-colors ${
                  active
                    ? "border-voltage-yellow bg-carbon text-paper"
                    : "border-transparent text-paper/60 hover:bg-carbon/60 hover:text-paper"
                }`}
              >
                <span className={`w-4 text-center ${active ? "text-voltage-yellow" : "text-paper/35"}`} aria-hidden="true">
                  ›
                </span>
                <span className="flex-1">{p.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-1 border-t-2 border-paper/10 px-3 py-4">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/50 hover:text-voltage-yellow"
          >
            View live site ↗
          </a>
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-paper/50 hover:text-signal-red"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
