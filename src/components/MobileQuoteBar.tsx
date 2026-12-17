"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * "Get a quote", always one tap away on a phone, where the top bar only has
 * room for the menu. It appears once the visitor has scrolled past the
 * first screen and stays out of the way on the contact page, which is a
 * form already.
 */
export default function MobileQuoteBar({ label, href }: { label: string; href: string }) {
  const path = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.6);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  if (!show || path === "/contact") return null;
  return (
    <div className="mobile-quote fixed inset-x-0 bottom-0 z-[65] border-t-[3px] border-paper bg-void p-3 lg:hidden">
      <Link href={href} className="cta-solid press t-label block border-[3px] px-4 py-3.5 text-center">
        {label}
      </Link>
    </div>
  );
}
