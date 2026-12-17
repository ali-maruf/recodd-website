import { getContent } from "@/lib/content";
import MagneticButton from "@/components/MagneticButton";
import RegistrationMarks from "@/components/RegistrationMarks";

/**
 * WEBSITES — the cross-link band on the video page.
 *
 * The build prices live on /websites and nowhere else, so the two pages
 * never compete for the same search or drift apart. This band exists to
 * catch the visitor who landed on the video page but came for a website.
 */
export default async function WebBuild() {
  const content = await getContent();
  const { website } = content;
  const headline = website.tiers[0];

  return (
    <section
      id="web"
      className="relative scroll-mt-32 overflow-hidden border-y-[6px] border-void bg-voltage-yellow px-4 py-16 md:px-6 md:py-20"
      data-section="02"
      data-section-label="WEBSITES"
      aria-labelledby="web-title"
    >
      <RegistrationMarks colour="var(--color-void)" inset="1rem" />

      <div className="relative z-10 mx-auto flex max-w-[1600px] flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <p className="t-label mb-4 text-signal-red">{website.eyebrow}</p>
          <h2 id="web-title" className="t-display text-void" style={{ fontSize: "clamp(2rem, 5.5vw, 4.4rem)" }}>
            {website.title}
          </h2>
          <p className="t-body mt-5 text-lg text-void/75">{website.sub}</p>
          <p className="t-label mt-6 text-void/60">
            FROM ${headline.price.toLocaleString("en-AU")} AUD, ONE-OFF{website.bundle.trim() ? ` — ${website.bundle.toUpperCase()}` : ""}
          </p>
        </div>

        <div className="shrink-0">
          <MagneticButton href="/websites" variant="black">
            SEE WEBSITE PRICING
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
