"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

type Item = { code: string; title: string; line: string };

/**
 * THE WEBSITE FACTORY.
 *
 * A pixel assembly line: as the visitor scrolls through what every build
 * includes, the parts are added to a website on the conveyor, one station
 * at a time. The words on the right are the real list (Admin → Site copy →
 * Websites → Included), so the demonstration always matches the offer.
 *
 * The drawing is decoration (aria-hidden); every word lives in the list,
 * which reads top to bottom with or without the animation. With reduced
 * motion the site on the belt is shown finished and nothing moves.
 */

// What each station adds, by position in the list. Extra items get a tag.
const PARTS = ["copy", "phone", "booking", "google", "launch"] as const;

export default function Factory({ items, url, image }: { items: Item[]; url: string; image?: string }) {
  const [scrolled, setStage] = useState(-1);
  const reduced = useReducedMotion();
  // With reduced motion the site is shown finished.
  const stage = reduced ? items.length - 1 : scrolled;
  const cards = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = cards.current.indexOf(e.target as HTMLLIElement);
          if (i >= 0) setStage(i);
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    cards.current.forEach((c) => c && io.observe(c));
    return () => io.disconnect();
  }, []);

  const has = (part: (typeof PARTS)[number]) => {
    const at = PARTS.indexOf(part);
    return at < items.length && stage >= at;
  };

  return (
    <div className="factory grid gap-0 lg:grid-cols-12">
      {/* The line itself. Sticky beside the list on a laptop, above it on a phone. */}
      <div className="factory-stage sticky top-[4.5rem] z-10 h-[46svh] lg:top-[5.6rem] lg:col-span-7 lg:h-[calc(100svh-5.6rem)]" aria-hidden="true">
        <div className="factory-room">
          <div className="factory-lamps">
            {[0, 1, 2].map((i) => (
              <span key={i} className="factory-lamp" style={{ left: `${18 + i * 32}%` }} />
            ))}
          </div>

          {/* Robot arms, one per station, that dip when their part goes on. */}
          <div className="factory-arms">
            {PARTS.slice(0, Math.min(items.length, 5)).map((p, i) => (
              <span key={p} className={`factory-arm ${stage === i ? "is-working" : ""}`} style={{ left: `${10 + i * 19}%` }}>
                <i />
                <b>{items[i]?.code}</b>
              </span>
            ))}
          </div>

          {/* The website being built. */}
          <div className="factory-product">
            <div className={`fp-browser ${stage >= 0 ? "is-on" : ""}`}>
              <div className="fp-bar">
                <span className="fp-dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="fp-url">{has("launch") ? `https://${url}` : "localhost / draft"}</span>
                {has("launch") && <span className="fp-live">LIVE</span>}
              </div>
              <div className="fp-page">
                {/* Layout first: the wireframe the parts drop into. */}
                <div className="fp-grid" />
                <div className={`fp-copy ${has("copy") ? "is-in" : ""}`}>
                  <span className="fp-h" />
                  <span className="fp-h short" />
                  <span className="fp-p" />
                  <span className="fp-p" />
                  <span className="fp-p shorter" />
                </div>
                <div className={`fp-photo ${has("copy") ? "is-in" : ""}`}>
                  {image ? <span style={{ backgroundImage: `url(${image})` }} /> : null}
                </div>
                <div className={`fp-book ${has("booking") ? "is-in" : ""}`}>
                  <span className="fp-field" />
                  <span className="fp-field" />
                  <span className="fp-cta">BOOK / ENQUIRE</span>
                </div>
              </div>
            </div>

            <div className={`fp-phone ${has("phone") ? "is-in" : ""}`}>
              <span className="fp-notch" />
              <span className="fp-h" />
              <span className="fp-p" />
              <span className="fp-p shorter" />
              {has("booking") && <span className="fp-cta small">BOOK</span>}
            </div>

            <div className={`fp-search ${has("google") ? "is-in" : ""}`}>
              <span className="fp-pin" />
              <span className="fp-result">
                <b>{url}</b>
                <i />
                <i className="short" />
              </span>
            </div>

            {has("launch") && <span className="fp-stamp">SHIPPED</span>}
          </div>

          <div className="factory-belt">
            <span className="factory-rollers" />
          </div>
          <p className="factory-counter t-label tnum">
            STATION {String(Math.max(0, stage + 1)).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </p>
        </div>
      </div>

      {/* The real list: what every build includes, one station per item. */}
      <ol className="relative z-0 lg:col-span-5">
        {items.map((item, i) => (
          <li
            key={item.code}
            ref={(el) => {
              cards.current[i] = el;
            }}
            className={`factory-card flex min-h-[48svh] flex-col justify-center border-b-[3px] border-paper/15 px-4 py-12 md:px-10 lg:min-h-[70svh] ${stage === i ? "is-active" : ""}`}
          >
            <span className="t-label text-paper/45 tnum">
              STATION {String(i + 1).padStart(2, "0")} · PART {item.code}
            </span>
            <h3 className="t-sub mt-4 text-3xl text-paper md:text-4xl">{item.title}</h3>
            <p className="t-body mt-4 max-w-md text-lg text-paper/70">{item.line}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
