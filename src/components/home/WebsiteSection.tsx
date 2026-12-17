import { getContent } from "@/lib/content";
import GlitchText from "@/components/GlitchText";
import MagneticButton from "@/components/MagneticButton";
import RegistrationMarks from "@/components/RegistrationMarks";

/**
 * HOME: WHAT EVERY BUILD DOES.
 * A split, not a grid: the argument on the left, the four things every
 * build has to get right as a ruled list on the right. The picture of the
 * site itself lives in the hero, so this section stays text.
 */
export default async function WebsiteSection() {
  const content = await getContent();
  const { website } = content;

  return (
    <section
      className="section-y relative overflow-hidden border-b-[6px] border-paper bg-carbon"
      data-section="05"
      data-section-label="EVERY BUILD"
      aria-labelledby="website-title"
    >
      <RegistrationMarks colour="var(--color-voltage-yellow)" inset="1rem" />

      <div className="wrap relative z-10 grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <p className="t-label mb-4 text-voltage-yellow">{website.eyebrow}</p>
          <h2 id="website-title" className="t-display t-d2 text-paper">
            <GlitchText text={website.title} />
          </h2>
          <p className="t-lead mt-6 max-w-md text-paper/70">{website.sub}</p>

          <div className="mt-9">
            <MagneticButton href="/websites" variant="yellow">
              SEE WHAT A BUILD INCLUDES
            </MagneticButton>
          </div>
          <p className="t-label mt-8 text-paper/60">{website.kicker}</p>
        </div>

        <ul className="border-t-[3px] border-paper/25 lg:col-span-6 lg:col-start-7">
          {website.points.map((pt) => (
            <li key={pt.code} className="grid grid-cols-[auto_1fr] gap-5 border-b-[3px] border-paper/25 py-6">
              <span className="t-label tnum pt-1 text-voltage-yellow">{pt.code}</span>
              <span>
                <span className="t-sub block text-xl text-paper md:text-2xl">{pt.title}</span>
                <span className="t-body mt-2 block text-paper/60">{pt.line}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
