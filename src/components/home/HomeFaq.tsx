import Link from "next/link";
import { getContent } from "@/lib/content";

/**
 * HOME: QUESTIONS.
 * The first three website questions, straight from `websites.faq`. Native
 * <details>, so it works without script and reads correctly to a screen
 * reader.
 */
export default async function HomeFaq() {
  const content = await getContent();
  const head = content.home.faq;
  const items = content.websites.faq.slice(0, 3);
  if (items.length === 0) return null;

  return (
    <section
      className="section-y border-t-[6px] border-paper bg-carbon"
      data-section="06"
      data-section-label="QUESTIONS"
      aria-labelledby="home-faq-title"
    >
      <div className="wrap grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="t-label mb-4 text-voltage-yellow">{head.eyebrow}</p>
          <h2 id="home-faq-title" className="t-display t-d2 text-paper">
            {head.title}
          </h2>
          <Link href="/websites" data-cursor="link" className="link-rule mt-8 inline-block">
            {head.link} ↗
          </Link>
        </div>

        <div className="border-t-[3px] border-paper lg:col-span-8">
          {items.map((item) => (
            <details key={item.q} className="group border-b-[3px] border-paper py-5">
              <summary className="flex cursor-pointer items-center justify-between gap-6 text-left marker:content-none [&::-webkit-details-marker]:hidden">
                <span className="t-sub text-lg text-paper md:text-xl">{item.q}</span>
                <span
                  className="t-sub shrink-0 text-2xl text-voltage-yellow transition-transform group-open:rotate-45"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <p className="t-body mt-4 max-w-2xl text-paper/70">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
