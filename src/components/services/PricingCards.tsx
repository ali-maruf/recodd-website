import { getContent } from "@/lib/content";
import MagneticButton from "@/components/MagneticButton";

export default async function PricingCards() {
  const content = await getContent();
  const { pricing } = content.services;

  return (
    <section
      className="border-y-[6px] border-void bg-paper px-4 py-20 md:px-6 md:py-28"
      data-section="03"
      data-section-label="PRICING"
      aria-labelledby="pricing-title"
    >
      <div className="mx-auto max-w-[1600px]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2
            id="pricing-title"
            className="t-display text-void"
            style={{ fontSize: "clamp(2.6rem, 8vw, 7rem)" }}
          >
            PRICING
          </h2>
          <p className="t-label max-w-sm text-void/55">{pricing.gstNote}</p>
        </div>

        <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8 lg:gap-12">
          {pricing.tiers.map((tier) => {
            const flagged = Boolean(tier.flag);
            return (
              <article
                key={tier.name}
                className={`relative flex flex-col border-[4px] border-void p-7 md:p-8 ${
                  flagged
                    ? "bg-void text-paper hard-shadow-red md:-translate-y-6"
                    : "bg-paper text-void hard-shadow"
                }`}
              >
                {flagged && (
                  <span className="t-label absolute -top-[4px] left-6 -translate-y-full border-[4px] border-void bg-voltage-yellow px-3 py-2 text-void">
                    {tier.flag}
                  </span>
                )}

                <h3
                  className="t-display"
                  style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}
                >
                  {tier.name}
                </h3>
                <p
                  className={`t-body mt-2 ${flagged ? "text-paper/55" : "text-void/55"}`}
                >
                  {tier.line}
                </p>

                <p className="mt-8 flex items-baseline gap-1">
                  <span
                    className="t-display tnum"
                    style={{
                      fontSize: "clamp(2.6rem, 6vw, 4.2rem)",
                      color: flagged ? "var(--color-voltage-yellow)" : "var(--color-void)",
                    }}
                  >
                    ${tier.price.toLocaleString("en-AU")}
                  </span>
                  <span className={`t-label ${flagged ? "text-paper/50" : "text-void/50"}`}>
                    {tier.period}
                  </span>
                </p>
                <p className={`t-label mt-2 ${flagged ? "text-paper/40" : "text-void/40"}`}>
                  AUD
                </p>

                <ul
                  className={`mt-8 flex flex-col gap-0 border-t-[3px] ${
                    flagged ? "border-paper/20" : "border-void/20"
                  }`}
                >
                  {tier.features.map((f) => (
                    <li
                      key={f}
                      className={`t-body flex items-start gap-3 border-b-[3px] py-3 text-sm ${
                        flagged ? "border-paper/10 text-paper/80" : "border-void/10 text-void/80"
                      }`}
                    >
                      <span
                        className="mt-[0.45em] block h-2 w-2 shrink-0"
                        style={{
                          background: flagged
                            ? "var(--color-voltage-yellow)"
                            : "var(--color-signal-red)",
                        }}
                        aria-hidden="true"
                      />
                      {f}
                    </li>
                  ))}
                </ul>

                <div className="mt-8 pt-2">
                  <MagneticButton
                    href="/contact?need=video"
                    variant={flagged ? "yellow" : "black"}
                    className="w-full"
                  >
                    {tier.cta}
                  </MagneticButton>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
