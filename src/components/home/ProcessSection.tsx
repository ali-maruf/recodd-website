import { getContent } from "@/lib/content";

/**
 * HOME: HOW IT WORKS.
 * The same four steps as /websites (one source: `websites.process`), as a
 * numbered rail on yellow so it reads as a break between the offer and the
 * detail.
 */
export default async function ProcessSection() {
  const content = await getContent();
  const { process, timeline } = content.websites;
  const head = content.home.process;

  return (
    <section
      className="section-y border-y-[6px] border-void bg-voltage-yellow"
      data-section="04"
      data-section-label="PROCESS"
      aria-labelledby="home-process-title"
    >
      <div className="wrap">
        <p className="t-label mb-4 text-void/75">{head.eyebrow}</p>
        <h2 id="home-process-title" className="t-display t-d2 text-void">
          {head.title}
        </h2>

        <ol className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-2 xl:grid-cols-4">
          {process.items.map((step) => (
            <li key={step.n} className="border-t-[4px] border-void pt-5">
              <span className="t-sub tnum block text-3xl text-void/60">{step.n}</span>
              <h3 className="t-sub mt-3 text-2xl text-void">{step.title}</h3>
              <p className="t-body mt-3 text-void/80">{step.line}</p>
            </li>
          ))}
        </ol>

        <p className="t-body mt-10 max-w-2xl text-void/80">{timeline}</p>
      </div>
    </section>
  );
}
