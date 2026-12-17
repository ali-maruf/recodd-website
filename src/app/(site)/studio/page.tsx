import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import GlitchText from "@/components/GlitchText";
import Dollhouse from "@/components/studio/Dollhouse";
import Ticker from "@/components/Ticker";
import CtaBlock from "@/components/home/CtaBlock";
import RegistrationMarks from "@/components/RegistrationMarks";

export const metadata: Metadata = {
  title: "Studio — A Small Sydney Website and Content Studio",
  description:
    "REC ODD STUDIOS is a three-person studio in Sydney building websites for businesses in Australia and around the world. Fixed prices, and what we build is yours to keep.",
  alternates: { canonical: "/studio" },
};

/**
 * STUDIO — editorial two-column. Text-led, generous measure, asymmetric
 * columns. No pinning, no rails: the quietest page on the site by design.
 */
export default async function StudioPage() {
  const content = await getContent();
  const { studio } = content;
  // Placeholder crew members stay editable in the admin but are never
  // shown publicly — an unnamed card reads as an unfinished site.
  const team = studio.team.filter((m) => m.name.trim() && !m.name.startsWith("TODO"));
  // The kit list is off by default: a spec sheet is not what a website
  // buyer came for. Switch it on in Admin → Site copy → Studio → Kit → Show.
  const kitRows = studio.kit.show ? studio.kit.rows.filter((r) => r.item.trim()) : [];

  return (
    <div className="pt-[4.5rem] md:pt-[5.6rem]">
      {/* MASTHEAD */}
      <header
        className="relative border-b-[6px] border-paper bg-void px-4 py-16 md:px-6 md:py-28"
        data-section="01"
        data-section-label="STUDIO"
      >
        <RegistrationMarks />
        <div className="mx-auto max-w-[1600px]">
          <p className="t-label mb-6 text-signal-red">{studio.eyebrow}</p>
          <h1 className="t-display t-d1 text-paper">
            <GlitchText text={studio.title} />
          </h1>
        </div>
      </header>

      {/* TEAM — the dollhouse. Hidden until at least one member is named. */}
      {team.length > 0 && (
        <section
          className="room-studio bg-void px-4 py-20 md:px-6 md:py-28"
          data-section="03"
          data-section-label="THE CREW"
          aria-labelledby="team-title"
        >
          <div className="mx-auto max-w-[1600px]">
            <p className="t-label mb-4 flex flex-wrap items-center gap-3 text-paper/60">
              <span className="factory-sign">THE AFTER-HOURS DOLLHOUSE</span>
              {team.length} PEOPLE · ODD HOURS
            </p>
            <h2 id="team-title" className="t-display t-d2 text-paper">
              WHO YOU DEAL WITH
            </h2>
            <div className="mt-12">
              <Dollhouse team={team} />
            </div>
          </div>
        </section>
      )}

      {/* THE STORY — two column editorial */}
      <section
        className="bg-void px-4 py-16 md:px-6 md:py-24"
        data-section="02"
        data-section-label="THE STORY"
        aria-label="About the studio"
      >
        <div className="mx-auto max-w-[1600px]">
          {studio.story.map((block, i) => (
            <div
              key={block.h}
              className="grid gap-6 border-t-[3px] border-paper/20 py-12 md:grid-cols-12 md:gap-12"
            >
              <div className="md:col-span-4">
                <span className="t-label block text-paper/30 tnum">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="t-sub mt-4 text-2xl text-voltage-yellow md:text-4xl">
                  {block.h}
                </h2>
              </div>
              <div className="md:col-span-7 md:col-start-6">
                <p className="t-body text-lg text-paper/75 md:text-xl">{block.p}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Ticker bg="var(--color-signal-red)" fg="var(--color-void)" speed={30} />

      {/* HOW WE'RE DIFFERENT */}
      <section
        className="border-y-[6px] border-void bg-voltage-yellow px-4 py-20 md:px-6 md:py-28"
        data-section="04"
        data-section-label="HOW WE WORK"
        aria-labelledby="different-title"
      >
        <div className="mx-auto max-w-[1600px]">
          <h2
            id="different-title"
            className="t-display t-d2 text-void"
          >
            HOW WE WORK
          </h2>

          <dl className="mt-14 border-t-[4px] border-void">
            {studio.different.map((d) => (
              <div
                key={d.n}
                className="grid gap-4 border-b-[4px] border-void py-10 md:grid-cols-12 md:gap-10"
              >
                <dt className="md:col-span-5">
                  <span className="t-label block text-void/45 tnum">{d.n}</span>
                  <span className="t-sub mt-3 block text-2xl text-void md:text-4xl">{d.h}</span>
                </dt>
                <dd className="t-body text-lg text-void/75 md:col-span-6 md:col-start-7 md:text-xl">
                  {d.p}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* KIT LIST — spec sheet, tabular. Hidden unless switched on. */}
      {kitRows.length > 0 && (
      <section
        className="bg-void px-4 py-20 md:px-6 md:py-28"
        data-section="05"
        data-section-label="KIT"
        aria-labelledby="kit-title"
      >
        <div className="mx-auto max-w-[1300px]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2
              id="kit-title"
              className="t-display text-paper"
              style={{ fontSize: "clamp(2.2rem, 6vw, 5rem)" }}
            >
              {studio.kit.title}
            </h2>
            {studio.kit.note && <p className="t-label text-paper/35">{studio.kit.note}</p>}
          </div>

          <table className="mt-12 w-full border-collapse border-[3px] border-paper">
            <caption className="sr-only">
              Camera, lens, lighting, audio and post-production kit used on every shoot.
            </caption>
            <thead>
              <tr className="border-b-[3px] border-paper">
                <th scope="col" className="t-label px-4 py-4 text-left text-paper/40">CAT</th>
                <th scope="col" className="t-label px-4 py-4 text-left text-paper/40">ITEM</th>
                <th scope="col" className="t-label px-4 py-4 text-right text-paper/40">SPEC</th>
              </tr>
            </thead>
            <tbody>
              {kitRows.map((row) => (
                <tr key={row.item} className="border-b-[3px] border-paper/15 last:border-b-0">
                  <th scope="row" className="t-label px-4 py-4 text-left text-voltage-yellow">
                    {row.cat}
                  </th>
                  <td className="t-body px-4 py-4 text-paper/85">{row.item}</td>
                  <td className="t-label px-4 py-4 text-right text-paper/45 tnum">{row.spec}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      )}

      <CtaBlock section="06" />
    </div>
  );
}
