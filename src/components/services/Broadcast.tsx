"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useContent } from "@/components/ContentProvider";

/**
 * THE PIRATE BROADCAST STATION — /services.
 *
 * A wall of CRT screens with a channel selector. Each channel is one step
 * of how video works (Admin → Site copy → Video → Process): tuning in puts
 * that step on the big screen. "Broadcast coming soon" runs on the small
 * screens as decoration only; the real status, that video bookings are not
 * open yet, sits outside the screens in plain type with the register-
 * interest link, so nothing about availability is hidden in the set.
 *
 * The selector is a tab list: arrow keys move between channels, and every
 * channel's text is in the page whether or not it is showing.
 */
export default function Broadcast() {
  const { services } = useContent();
  const steps = services.process;
  const [ch, setCh] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const cta = (services as unknown as { cta?: { label: string; href: string; line: string } }).cta;

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? steps.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const n = (to + steps.length) % steps.length;
    setCh(n);
    tabs.current[n]?.focus();
  };

  return (
    <section className="room-broadcast" data-section="01" data-section-label="BROADCAST" aria-labelledby="broadcast-title">
      <div className="wrap section-y">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="t-label mb-5 flex flex-wrap items-center gap-3 text-paper/60">
              <span className="factory-sign">PIRATE BROADCAST STATION</span>
              CH 01–{String(steps.length).padStart(2, "0")}
            </p>
            <h1 id="broadcast-title" className="t-display t-d1 text-paper">
              {services.title}
            </h1>
            <p className="t-lead mt-6 max-w-xl text-paper/75">{services.sub}</p>
          </div>

          {/* The real status, in plain type and outside the screens. */}
          <div className="lg:col-span-5">
            <div className="onair-notice keep-night" role="note">
              <p className="t-label flex items-center gap-3">
                <span className="block h-3 w-3 bg-void" aria-hidden="true" />
                VIDEO BOOKINGS: NOT OPEN YET
              </p>
              <p className="t-body mt-3 text-base">{cta?.line ?? services.eyebrow}</p>
              <Link href={cta?.href ?? "/contact?need=video"} className="onair-cta t-label mt-5">
                {cta?.label ?? "REGISTER INTEREST"} →
              </Link>
            </div>
          </div>
        </div>

        <div className="crt-wall mt-14">
          {/* Small screens: decoration, the station's test patterns. */}
          <div className="crt-side" aria-hidden="true">
            {["BROADCAST COMING SOON", "PLEASE STAND BY", "WE SHOOT THE ODD"].map((t, i) => (
              <div key={t} className={`crt crt-small crt-${i}`}>
                <div className="crt-glass">
                  <span className="crt-bars" />
                  <span className="crt-caption t-label">{t}</span>
                </div>
              </div>
            ))}
          </div>

          {/* The main screen: whichever channel is tuned in. */}
          <div className="crt crt-main">
            <div className="crt-glass">
              {steps.map((s, i) => (
                <div key={s.step} id={`ch-${i}`} role="tabpanel" aria-labelledby={`ch-tab-${i}`} hidden={ch !== i} className="crt-channel">
                  <p className="t-label crt-osd">
                    CH {s.step} <span aria-hidden="true">· ▶ LIVE PREVIEW</span>
                  </p>
                  <h2 className="t-display crt-title">{s.name}</h2>
                  <p className="t-body crt-line">{s.line}</p>
                  <ul className="crt-list">
                    {s.detail.map((d) => (
                      <li key={d} className="t-label">
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <span className="crt-scan" aria-hidden="true" />
            </div>
            <div className="crt-controls">
              <span className="t-label crt-brand" aria-hidden="true">
                RECODD · ODDVISION
              </span>
              <div role="tablist" aria-label="Channels: how video works" className="crt-dial">
                {steps.map((s, i) => (
                  <button
                    key={s.step}
                    ref={(el) => {
                      tabs.current[i] = el;
                    }}
                    id={`ch-tab-${i}`}
                    type="button"
                    role="tab"
                    data-sfx="select"
                    aria-selected={ch === i}
                    aria-controls={`ch-${i}`}
                    tabIndex={ch === i ? 0 : -1}
                    onClick={() => setCh(i)}
                    onKeyDown={(e) => onKey(e, i)}
                    className="crt-key t-label"
                  >
                    <span className="tnum">{s.step}</span> {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
