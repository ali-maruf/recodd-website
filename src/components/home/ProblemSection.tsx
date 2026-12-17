import { getContent } from "@/lib/content";
import GlitchText from "@/components/GlitchText";

export default async function ProblemSection() {
  const content = await getContent();
  const { problem } = content.home;

  return (
    <section
      className="section-y bg-void"
      data-section="02"
      data-section-label="THE PROBLEM"
      aria-labelledby="problem-title"
    >
      <div className="wrap">
        <p className="t-label mb-4 text-signal-red">{problem.eyebrow}</p>
        <h2
          id="problem-title"
          className="t-display t-d2 max-w-4xl text-paper"
        >
          <GlitchText text={problem.title} />
        </h2>

        {/* Ruled rows rather than cards: three short statements, read in order. */}
        <ol className="mt-12 border-t-[3px] border-paper/25">
          {problem.cards.map((card) => (
            <li
              key={card.index}
              className="grid gap-3 border-b-[3px] border-paper/25 py-7 md:grid-cols-12 md:items-baseline md:gap-8"
            >
              <span className="t-label tnum text-signal-red md:col-span-1">{card.index}</span>
              <h3 className="t-sub text-xl text-paper md:col-span-5 md:text-2xl">{card.title}</h3>
              <p className="t-body text-paper/65 md:col-span-6">{card.line}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
