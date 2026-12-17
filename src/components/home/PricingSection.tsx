import Link from "next/link";
import { getContent } from "@/lib/content";
import GlitchText from "@/components/GlitchText";
import OfferLadder from "@/components/OfferLadder";

/**
 * HOME: WEBSITE OPTIONS.
 * The prices are on the home page on purpose: people deciding whether to
 * enquire want the number before they want the philosophy. The ladder
 * itself is shared with /websites, so the two can never disagree.
 */
export default async function PricingSection() {
  const content = await getContent();
  const { pricing } = content.home;

  return (
    <section
      id="pricing"
      className="section-y scroll-mt-28 bg-void"
      data-section="03"
      data-section-label="OPTIONS"
      aria-labelledby="home-pricing-title"
    >
      <div className="wrap">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="t-label mb-4 text-voltage-yellow">{pricing.eyebrow}</p>
            <h2 id="home-pricing-title" className="t-display t-d2 text-paper">
              <GlitchText text={pricing.title} />
            </h2>
            <p className="t-lead mt-5 max-w-xl text-paper/70">{pricing.sub}</p>
          </div>
          <Link href="/websites" data-cursor="link" className="link-rule shrink-0 self-start md:self-auto">
            {pricing.link} ↗
          </Link>
        </div>

        <div className="mt-12">
          <OfferLadder />
        </div>
      </div>
    </section>
  );
}
