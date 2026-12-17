import Link from "next/link";
import { getContent } from "@/lib/content";
import GlitchText from "@/components/GlitchText";
import MagneticButton from "@/components/MagneticButton";
import RegistrationMarks from "@/components/RegistrationMarks";

type Cta = { title: string; line: string; label: string; href: string; secondaryLabel?: string; secondaryHref?: string };

/**
 * `section` is the counter number; it closes several pages, so it varies.
 * `cta` swaps the words and links for a page with its own ending (Video).
 */
export default async function CtaBlock({ section = "09", cta: own }: { section?: string; cta?: Cta }) {
  const content = await getContent();
  const cta: Cta = own ?? content.home.cta;

  return (
    <section
      className="relative overflow-hidden bg-signal-red py-20 md:py-28"
      data-section={section}
      data-section-label="ENQUIRE"
      aria-labelledby="cta-title"
    >
      <RegistrationMarks colour="var(--color-void)" />

      <div className="wrap relative z-10 text-center">
        <h2 id="cta-title" className="t-display text-void" style={{ fontSize: "clamp(2.6rem, 8vw, 7.5rem)" }}>
          <GlitchText text={cta.title} />
        </h2>
        <p className="t-lead mx-auto mt-6 max-w-lg text-void/85">{cta.line}</p>
        <div className="mt-10 flex flex-col items-center gap-6">
          <MagneticButton href={cta.href} variant="black">
            {cta.label}
          </MagneticButton>
          {cta.secondaryLabel?.trim() && cta.secondaryHref && (
            <Link
              href={cta.secondaryHref}
              data-cursor="link"
              className="t-label border-b-[3px] border-void pb-1 text-void hover:border-paper hover:text-paper"
            >
              {cta.secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
