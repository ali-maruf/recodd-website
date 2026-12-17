"use client";

import { useEffect, useState } from "react";

/**
 * The phone call-to-action bar. It stays out of the way while the form is
 * on screen, so it never sits over the fields or the keyboard, and comes
 * back once the visitor has scrolled past it. Without script it does not
 * show at all; the form is already the first thing on the page.
 */
export default function StickyQuoteBar({ label }: { label: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const form = document.getElementById("quote");
    if (!form) return;
    const io = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting));
    io.observe(form);
    return () => io.disconnect();
  }, []);

  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t-4 border-[var(--g-ink)] bg-[var(--g-cream)] p-3 md:hidden">
      <a href="#quote" className="g-btn w-full">
        {label}
      </a>
    </div>
  );
}
