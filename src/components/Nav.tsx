"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useContent } from "@/components/ContentProvider";
import Wordmark from "./Wordmark";
import AmbientControls from "./AmbientControls";

export default function Nav() {
  const content = useContent();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Which link is "current" is decided after mount, for the same reason as
  // the HUD slate: server-regenerated HTML may not know the visitor's path.
  const [current, setCurrent] = useState("");
  useEffect(() => setCurrent(pathname), [pathname]);

  // Close the panel on navigation.
  useEffect(() => setOpen(false), [pathname]);

  // Lock scroll behind the mobile panel, and let Escape dismiss it.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-[70] md:top-8">
      <nav
        className="relative z-[71] flex items-center justify-between border-b-[3px] border-paper bg-void px-4 py-3 md:px-6 md:py-2"
        aria-label="Primary"
      >
        <Link
          href="/"
          className="text-paper transition-colors hover:text-voltage-yellow"
          aria-label="REC ODD STUDIOS — home"
          data-cursor="link"
        >
          <Wordmark size={0.72} />
        </Link>

        <ul className="hidden items-center gap-5 lg:flex xl:gap-8">
          {content.nav.map((item) => {
            const active = current === item.href || current.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  data-cursor="link"
                  aria-current={active ? "page" : undefined}
                  className={`t-label relative py-2 transition-colors ${
                    active ? "text-voltage-yellow" : "text-paper hover:text-voltage-yellow"
                  }`}
                >
                  <span className="text-paper/30 mr-2 tnum">{item.scene}</span>
                  {item.label}
                  {active && (
                    <span className="absolute -bottom-0.5 left-0 block h-[3px] w-full bg-voltage-yellow" />
                  )}
                </Link>
              </li>
            );
          })}
          <li>
            <AmbientControls />
          </li>
          <li>
            <Link
              href={content.site.navCta.href}
              data-cursor="link"
              className="t-label whitespace-nowrap cta-solid press border-[3px] px-4 py-2.5 hover:border-voltage-yellow hover:bg-voltage-yellow hover:text-void"
            >
              {content.site.navCta.label}
            </Link>
          </li>
        </ul>

        <div className="flex items-center gap-2 lg:hidden">
        <AmbientControls />
        <button
          type="button"
          className="t-label border-[3px] border-paper px-3 py-2 text-paper"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "CLOSE" : "MENU"}
        </button>
        </div>
      </nav>

      {/* Mobile panel — full bleed, hard red, no animation beyond a wipe. */}
      <div
        id="mobile-nav"
        hidden={!open}
        className="fixed inset-0 top-0 z-[69] flex flex-col justify-between overflow-y-auto bg-signal-red px-6 pb-10 pt-24 md:pt-28 lg:hidden"
      >
        <ul className="flex flex-col gap-2">
          {content.nav.map((item) => (
            <li key={item.href} className="border-b-[3px] border-void/30 py-3">
              <Link href={item.href} className="t-display block text-void" style={{ fontSize: "clamp(2rem, 10vw, 3.5rem)" }}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={content.site.navCta.href}
          className="t-label mt-8 block border-[3px] border-void bg-void px-5 py-4 text-center text-voltage-yellow"
        >
          {content.site.navCta.label}
        </Link>

        <div className="mt-8 flex items-end justify-between text-void">
          <Wordmark size={0.8} />
          <span className="t-label">{content.site.instagramHandle}</span>
        </div>
      </div>
    </header>
  );
}
