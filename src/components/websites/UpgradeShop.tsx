"use client";

import Link from "next/link";
import { useState } from "react";
import type { Content } from "@/lib/content-types";
import { tierTiming } from "@/lib/timeline";

type Tier = Content["website"]["tiers"][number];

const aud = (n: number) => `$${n.toLocaleString("en-AU")}`;

type AddOn = { name: string; line: string; cta: string; href: string; status: string };

/**
 * THE UPGRADE SHOP — the build packages as oversized game cartridges.
 *
 * Every cartridge shows its name, price, line, page count and timing, so
 * the two can be compared at a glance. Selecting one slots it into the
 * console, which lists everything it includes. Maintenance sits beside
 * them as an optional power-up, priced per month, never mixed into a
 * build price. All figures come from the package list in the admin.
 */
export default function UpgradeShop({
  builds,
  monthly,
  video,
  note,
}: {
  builds: Tier[];
  monthly: Tier[];
  video: AddOn;
  note: string;
}) {
  const [picked, setPicked] = useState(0);
  const tier = builds[picked] ?? builds[0];
  if (!tier) return null;

  return (
    <div className="shop">
      <div className="grid gap-10 xl:grid-cols-12">
        {/* The cartridges. */}
        <div className="xl:col-span-7">
          <p className="t-label mb-5 text-paper/60">CHOOSE A CARTRIDGE · ONE-OFF BUILDS</p>
          <div className={`grid gap-6 ${builds.length > 1 ? "sm:grid-cols-2" : ""}`}>
            {builds.map((t, i) => {
              const on = i === picked;
              const pages = t.features[0];
              const timing = tierTiming(t.features);
              return (
                <button
                  key={t.name}
                  type="button"
                  data-sfx="select"
                  aria-pressed={on}
                  onClick={() => setPicked(i)}
                  className={`cart ${t.flag ? "cart-flag" : ""} ${on ? "is-picked" : ""} text-left`}
                >
                  <span className="cart-ridges" aria-hidden="true" />
                  <span className="cart-label">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="t-label cart-chip">{t.flag || "CARTRIDGE " + String(i + 1).padStart(2, "0")}</span>
                      <span className="t-label cart-state">{on ? "INSERTED" : "SELECT"}</span>
                    </span>
                    <span className="t-display cart-name mt-4 block">{t.name}</span>
                    <span className="mt-3 flex flex-wrap items-baseline gap-x-2">
                      <span className="t-sub tnum cart-price">{aud(t.price)}</span>
                      <span className="t-label">ONE-OFF · AUD</span>
                    </span>
                    <span className="t-body mt-3 block text-sm cart-line">{t.line}</span>
                    <span className="mt-4 flex flex-col gap-1.5">
                      {[pages, timing].filter(Boolean).map((f) => (
                        <span key={f} className="t-label flex items-center gap-2">
                          <i className="cart-dot" aria-hidden="true" />
                          {f}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="cart-pins" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* Power-ups: optional, monthly, never part of a build price. */}
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {monthly.map((m) => (
              <div key={m.name} className="powerup">
                <span className="powerup-icon" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="t-label text-paper/60">OPTIONAL POWER-UP · ANY BUILD</p>
                  <h3 className="t-sub mt-2 text-xl text-paper">{m.name}</h3>
                  <p className="mt-1">
                    <span className="t-sub tnum text-2xl text-voltage-yellow">{aud(m.price)}</span>
                    <span className="t-label ml-2 text-paper/60">PER MONTH</span>
                  </p>
                  <p className="t-body mt-2 text-sm text-paper/70">
                    {m.line} {m.features.join(" · ")}
                  </p>
                </div>
              </div>
            ))}
            <div className="powerup powerup-locked">
              <span className="powerup-icon" aria-hidden="true" />
              <div className="min-w-0">
                <p className="t-label text-paper/60">{video.status}</p>
                <h3 className="t-sub mt-2 text-xl text-paper">{video.name}</h3>
                <p className="t-body mt-2 text-sm text-paper/70">{video.line}</p>
                <Link href={video.href} className="link-rule mt-3 inline-block">
                  {video.cta}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* The console: whatever is inserted, in full. */}
        <div className="xl:col-span-5">
          <div className="console" aria-live="polite">
            <div className="console-top">
              <span className="console-slot" aria-hidden="true">
                <span>{tier.name}</span>
              </span>
              <span className="t-label flex items-center gap-2">
                <span className="rec-dot block h-2.5 w-2.5 bg-signal-red" aria-hidden="true" />
                NOW PLAYING
              </span>
            </div>
            <div className="console-screen">
              <p className="t-label console-dim">
                {tier.name} · {aud(tier.price)} ONE-OFF
              </p>
              <h3 className="t-sub mt-3 text-2xl">EVERYTHING IN THIS CARTRIDGE</h3>
              <ul className="mt-4 grid gap-x-5 sm:grid-cols-2">
                {tier.features.map((f) => (
                  <li key={f} className="t-body flex items-start gap-2.5 border-b-[2px] border-current/15 py-2.5 text-sm">
                    <span className="console-tick" aria-hidden="true">+</span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="console-pad">
              <Link href="/book" className="console-start t-label">
                ▶ {tier.cta}
              </Link>
              {builds.length > 1 && (
                <button type="button" className="console-swap t-label" onClick={() => setPicked((picked + 1) % builds.length)}>
                  SWAP CARTRIDGE
                </button>
              )}
            </div>
          </div>
          {note && <p className="t-label mt-6 leading-relaxed text-paper/70">{note}</p>}
        </div>
      </div>
    </div>
  );
}
