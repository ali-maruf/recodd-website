import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "@/lib/content";
import GlitchText from "@/components/GlitchText";
import MagneticButton from "@/components/MagneticButton";
import RegistrationMarks from "@/components/RegistrationMarks";
import Ticker from "@/components/Ticker";
import Factory from "@/components/websites/Factory";
import UpgradeShop from "@/components/websites/UpgradeShop";
import { timelineNote } from "@/lib/timeline";

export const metadata: Metadata = {
  title: "Website Design & Build — Sydney Based, Working Worldwide",
  description:
    "Websites for businesses in Australia and around the world, built in Sydney. Three to five pages for $1,000 AUD. Written, designed and built by us, live within a week once your content is ready (Flagship: two weeks), and yours to keep.",
  alternates: { canonical: "/websites" },
};

/** Pricing and FAQ schema, so the prices can surface directly in search. */
async function JsonLd() {
  const { site, website, websites } = await getContent();
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: "Website design and build",
        serviceType: "Web design",
        provider: { "@id": `${site.url}/#business` },
        areaServed: [{ "@type": "Country", name: "Australia" }, { "@type": "Place", name: "Worldwide" }],
        offers: website.tiers.map((t) => ({
          "@type": "Offer",
          name: t.name,
          price: t.price,
          priceCurrency: "AUD",
          description: t.line,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: websites.faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}

/**
 * WEBSITES — the web build service in full.
 *
 * Structurally its own thing again: an editorial opening, a spec grid, a
 * numbered process rail, open pricing, then questions. No pinning, no
 * horizontal rail — this page is read, not performed.
 */
export default async function WebsitesPage() {
  const content = await getContent();
  const { websites, website } = content;
  const { pricing } = content.home;
  const builds = website.tiers.filter((t) => t.period !== "/MO");
  const monthly = website.tiers.filter((t) => t.period === "/MO");
  const videoOpen = content.services.pricing.show;
  const timing = timelineNote(content);

  return (
    <div className="room-websites pt-[4.5rem] md:pt-[5.6rem]">
      {await JsonLd()}

      {/* MASTHEAD */}
      <header
        className="relative border-b-[6px] border-paper bg-void px-4 py-16 md:px-6 md:py-28"
        data-section="01"
        data-section-label="WEBSITES"
      >
        <RegistrationMarks />
        <div className="mx-auto max-w-[1600px]">
          <p className="t-label mb-6 flex flex-wrap items-center gap-3 text-signal-red">
            <span className="factory-sign">THE WEBSITE FACTORY</span>
            {websites.eyebrow}
          </p>
          <h1 className="t-display t-d1 text-paper">
            <GlitchText text={websites.title} />
          </h1>
          <p className="t-lead mt-8 max-w-2xl text-paper/75">{websites.sub}</p>

          <div className="mt-10 flex flex-wrap gap-4">
            <MagneticButton href="/book" variant="red">
              {websites.cta.label}
            </MagneticButton>
            <MagneticButton href="#pricing" variant="outline">
              SEE PRICES
            </MagneticButton>
          </div>
        </div>
      </header>

      {/* INTRO — editorial two-column */}
      <section
        className="bg-void px-4 py-16 md:px-6 md:py-24"
        data-section="02"
        data-section-label="THE APPROACH"
        aria-label="How we think about websites"
      >
        <div className="mx-auto max-w-[1600px]">
          {websites.intro.map((block, i) => (
            <div
              key={block.h}
              className="grid gap-6 border-t-[3px] border-paper/20 py-12 md:grid-cols-12 md:gap-12"
            >
              <div className="md:col-span-4">
                <span className="t-label block text-paper/30 tnum">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="t-sub mt-4 text-2xl text-voltage-yellow md:text-4xl">{block.h}</h2>
              </div>
              <p className="t-body text-lg text-paper/75 md:col-span-7 md:col-start-6 md:text-xl">{block.p}</p>
            </div>
          ))}
        </div>
      </section>

      <Ticker bg="var(--color-signal-red)" fg="var(--color-void)" speed={30} />

      {/* WHAT'S INCLUDED — the assembly line */}
      <section
        className="bg-void"
        data-section="03"
        data-section-label="INCLUDED"
        aria-labelledby="included-title"
      >
        <div className="border-b-[3px] border-paper px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-[1600px]">
            <p className="t-label text-paper/60">SCROLL TO RUN THE LINE</p>
            <h2 id="included-title" className="t-display t-d2 mt-4 text-paper">
              {websites.included.title}
            </h2>
          </div>
        </div>
        <Factory items={websites.included.items} url={website.mock.url} image={website.mock.image} />
      </section>

      {/* PROCESS */}
      <section
        className="border-y-[6px] border-void bg-voltage-yellow px-4 py-20 md:px-6 md:py-28"
        data-section="04"
        data-section-label="PROCESS"
        aria-labelledby="process-title"
      >
        <div className="mx-auto max-w-[1600px]">
          <h2 id="process-title" className="t-display t-d2 text-void">
            {websites.process.title}
          </h2>

          <ol className="belt-steps mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {websites.process.items.map((step, i) => (
              <li key={step.n} className="belt-step">
                <span className="belt-machine" aria-hidden="true">
                  <i />
                  <b className="tnum">{step.n}</b>
                </span>
                <h3 className="t-sub mt-4 text-2xl text-void">{step.title}</h3>
                <p className="t-body mt-3 text-lg text-void/75">{step.line}</p>
                {i < websites.process.items.length - 1 && <span className="belt-arrow" aria-hidden="true" />}
              </li>
            ))}
          </ol>

          <p className="t-body mt-12 max-w-2xl text-lg text-void/80">{websites.timeline}</p>
        </div>
      </section>

      {/* PRICING */}
      <section
        id="pricing"
        className="scroll-mt-32 bg-void px-4 py-20 md:px-6 md:py-28"
        data-section="05"
        data-section-label="PRICING"
        aria-labelledby="pricing-title"
      >
        <div className="mx-auto max-w-[1600px]">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="t-label text-paper/60">THE UPGRADE SHOP</p>
              <h2 id="pricing-title" className="t-display t-d2 mt-4 text-paper">
                PRICING
              </h2>
            </div>
            <p className="t-lead max-w-md text-paper/70">{content.home.pricing.sub}</p>
          </div>

          <div className="mt-12">
            <UpgradeShop
              builds={builds}
              monthly={monthly}
              video={{
                name: pricing.addOns.content.name,
                line: pricing.addOns.content.line,
                cta: pricing.addOns.content.cta,
                href: pricing.addOns.content.href,
                status: videoOpen ? "OPTIONAL · MONTHLY" : "NOT OPEN FOR BOOKINGS YET",
              }}
              note={[timing, website.gstNote, website.bundle].filter((x) => x.trim()).join(" ")}
            />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        className="border-y-[6px] border-paper bg-carbon px-4 py-20 md:px-6 md:py-28"
        data-section="06"
        data-section-label="QUESTIONS"
        aria-labelledby="faq-title"
      >
        <div className="mx-auto max-w-[1100px]">
          <h2 id="faq-title" className="t-display t-d2 text-paper">
            QUESTIONS
          </h2>

          <div className="mt-12 border-t-[3px] border-paper">
            {websites.faq.map((item) => (
              /* <details> so it works without JavaScript and reads correctly
                 to a screen reader. */
              <details key={item.q} className="group border-b-[3px] border-paper py-5">
                <summary className="flex cursor-pointer items-center justify-between gap-6 text-left marker:content-none">
                  <span className="t-sub text-xl text-paper md:text-2xl">{item.q}</span>
                  <span
                    className="t-sub shrink-0 text-2xl text-voltage-yellow transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="t-body mt-4 max-w-2xl text-lg text-paper/65">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        className="relative overflow-hidden bg-signal-red px-4 py-24 text-center md:px-6 md:py-36"
        data-section="07"
        data-section-label="CONTACT"
        aria-labelledby="cta-title"
      >
        <RegistrationMarks colour="var(--color-void)" />
        <div className="relative z-10 mx-auto max-w-[1600px]">
          <h2 id="cta-title" className="t-display text-void" style={{ fontSize: "clamp(2.6rem, 8vw, 7.5rem)" }}>
            <GlitchText text={websites.cta.title} />
          </h2>
          <p className="t-body mx-auto mt-6 max-w-lg text-lg text-void/80">{websites.cta.line}</p>
          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <MagneticButton href="/book" variant="black">
              {websites.cta.label}
            </MagneticButton>
          </div>
          <p className="t-label mt-8 text-void/80">
            Want content or video as well?{" "}
            <Link href="/contact" className="underline">
              Use the contact page
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
