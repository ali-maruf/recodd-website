import Link from "next/link";
import { getContent } from "@/lib/content";
import MagneticButton from "@/components/MagneticButton";

const aud = (n: number) => `$${n.toLocaleString("en-AU")}`;

/**
 * THE OFFER, AS A LADDER.
 *
 * One-off builds sit side by side as cards: the smaller one to start with,
 * the full one as the main offer. Monthly extras are drawn differently, as
 * rows underneath, so nobody reads a recurring cost as part of the build
 * price or an optional extra as a requirement.
 *
 * Reads `website.tiers` (one edit moves the home page, /websites and /book)
 * and the cheapest video plan from `services.pricing.tiers`.
 */
export default async function OfferLadder({ headingLevel = "h3" }: { headingLevel?: "h3" | "h4" }) {
  const content = await getContent();
  const { website, services } = content;
  const { pricing } = content.home;
  const H = headingLevel;

  const builds = website.tiers.filter((t) => t.period !== "/MO");
  const monthly = website.tiers.filter((t) => t.period === "/MO");
  // No "from" price while the video plans are off sale.
  const videoFrom = services.pricing.show && services.pricing.tiers.length
    ? Math.min(...services.pricing.tiers.map((t) => t.price))
    : null;

  return (
    <div>
      <p className="t-label mb-5 text-paper/60">{pricing.oneOffLabel}</p>

      <div className={`grid gap-8 md:gap-6 lg:gap-10 ${builds.length > 1 ? "md:grid-cols-2" : ""}`}>
        {builds.map((tier, i) => {
          const flagged = Boolean(tier.flag);
          const tag = tier.flag || (i === 0 ? pricing.entryLabel : "");
          return (
            <article
              key={tier.name}
              className={`relative flex flex-col border-[4px] p-6 md:p-8 ${
                flagged ? "border-voltage-yellow bg-voltage-yellow text-void hard-shadow-red" : "border-paper bg-void text-paper"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <H className="t-display t-d3">{tier.name}</H>
                {tag && (
                  <span
                    className={`t-label px-2.5 py-2 ${
                      flagged ? "bg-void text-voltage-yellow" : "border-[2px] border-paper/40 text-paper/70"
                    }`}
                  >
                    {tag}
                  </span>
                )}
              </div>
              <p className={`t-body mt-3 ${flagged ? "text-void/70" : "text-paper/60"}`}>{tier.line}</p>

              <p className="mt-7 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span
                  className="t-sub tnum"
                  style={{
                    fontSize: "clamp(2.4rem, 4.4vw, 3.5rem)",
                    color: flagged ? "var(--color-void)" : "var(--ink-yellow)",
                  }}
                >
                  {aud(tier.price)}
                </span>
                <span className={`t-label ${flagged ? "text-void/65" : "text-paper/60"}`}>ONE-OFF · AUD</span>
              </p>

              <ul
                className={`mt-7 grid flex-1 content-start gap-x-6 border-t-[3px] sm:grid-cols-2 ${
                  flagged ? "border-void/25" : "border-paper/20"
                }`}
              >
                {tier.features.map((f) => (
                  <li
                    key={f}
                    className={`t-body flex items-start gap-3 border-b-[2px] py-3 text-sm ${
                      flagged ? "border-void/15 text-void/85" : "border-paper/10 text-paper/80"
                    }`}
                  >
                    <span
                      className="mt-[0.45em] block h-2 w-2 shrink-0"
                      style={{ background: flagged ? "var(--color-signal-red)" : "var(--color-voltage-yellow)" }}
                      aria-hidden="true"
                    />
                    {f}
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <MagneticButton href="/book" variant={flagged ? "black" : "yellow"} className="w-full">
                  {tier.cta}
                </MagneticButton>
              </div>
            </article>
          );
        })}
      </div>

      {/* MONTHLY, OPTIONAL — rows, not cards. */}
      <div className="mt-14 border-[3px] border-paper/30">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b-[3px] border-paper/30 px-5 py-4 md:px-7">
          <p className="t-label text-voltage-yellow">{pricing.addOns.eyebrow}</p>
          <p className="t-label text-paper/60">{pricing.addOns.note}</p>
        </div>

        {monthly.map((tier) => (
          <div
            key={tier.name}
            className="grid gap-4 border-b-[3px] border-paper/15 px-5 py-6 md:grid-cols-12 md:items-center md:gap-6 md:px-7"
          >
            <div className="md:col-span-3">
              <H className="t-sub text-xl text-paper md:text-2xl">{tier.name}</H>
              <p className="t-label mt-2 text-paper/60">WITH ANY BUILD</p>
            </div>
            <p className="t-body text-sm text-paper/65 md:col-span-5">{tier.features.join(" · ")}</p>
            <p className="md:col-span-2">
              <span className="t-sub tnum text-2xl text-voltage-yellow">{aud(tier.price)}</span>
              <span className="t-label mt-1 block text-paper/60">PER MONTH</span>
            </p>
            <div className="md:col-span-2 md:text-right">
              <Link href="/book" data-cursor="link" className="link-rule">
                {tier.cta}
              </Link>
            </div>
          </div>
        ))}

        <div className="grid gap-4 px-5 py-6 md:grid-cols-12 md:items-center md:gap-6 md:px-7">
          <div className="md:col-span-3">
            <H className="t-sub text-xl text-paper md:text-2xl">{pricing.addOns.content.name}</H>
            <p className="t-label mt-2 text-paper/60">{videoFrom !== null ? "WITH A BUILD OR ON ITS OWN" : "NOT OPEN FOR BOOKINGS YET"}</p>
          </div>
          <p className="t-body text-sm text-paper/65 md:col-span-5">{pricing.addOns.content.line}</p>
          <p className="md:col-span-2">
            {videoFrom !== null && (
              <>
                <span className="t-sub tnum text-2xl text-voltage-yellow">
                  <span className="t-label mr-2 align-middle text-paper/60">FROM</span>
                  {aud(videoFrom)}
                </span>
                <span className="t-label mt-1 block text-paper/60">PER MONTH</span>
              </>
            )}
          </p>
          <div className="md:col-span-2 md:text-right">
            <Link href={pricing.addOns.content.href} data-cursor="link" className="link-rule">
              {pricing.addOns.content.cta}
            </Link>
          </div>
        </div>
      </div>

      <p className="t-label mt-8 max-w-3xl leading-relaxed text-paper/60">
        {website.gstNote} {website.bundle}
      </p>
    </div>
  );
}
