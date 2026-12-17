import { getContent } from "@/lib/content";
import GlitchText from "@/components/GlitchText";
import MagneticButton from "@/components/MagneticButton";
import RegistrationMarks from "@/components/RegistrationMarks";
import SiteComposition from "@/components/SiteComposition";

/**
 * /work before anything is published.
 *
 * The route still has to be worth landing on, so instead of an empty rail it
 * says plainly that finished work is published here and points at the two
 * things a visitor can judge today: what a build includes and what it costs.
 * It disappears on its own the moment one project is ticked Published.
 */
export default async function WorkEmpty() {
  const content = await getContent();
  const { work, website } = content;

  return (
    <section
      className="relative overflow-hidden border-b-[6px] border-paper bg-void py-16 md:py-24"
      data-section="01"
      data-section-label="THE WORK"
      aria-labelledby="work-title"
    >
      <RegistrationMarks />
      <div className="wrap relative z-10 grid items-center gap-14 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="t-label mb-5 text-voltage-yellow">{work.eyebrow}</p>
          <h1 id="work-title" className="t-display t-d1 text-paper">
            <GlitchText text={work.empty.title} />
          </h1>
          <p className="t-lead mt-7 max-w-xl text-paper/75">{work.empty.line}</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <MagneticButton href={work.empty.primaryHref} variant="yellow">
              {work.empty.primaryLabel}
            </MagneticButton>
            <MagneticButton href={work.empty.secondaryHref} variant="red">
              {work.empty.secondaryLabel}
            </MagneticButton>
          </div>
        </div>
        <div className="lg:col-span-6 lg:pl-6">
          <SiteComposition
            url={website.mock.url}
            image={website.mock.image}
            imageMobile={website.mock.imageMobile}
            label={website.mock.label}
          />
        </div>
      </div>
    </section>
  );
}
