import type { Metadata } from "next";
import Broadcast from "@/components/services/Broadcast";
import PricingCards from "@/components/services/PricingCards";
import SessionIncludes from "@/components/services/SessionIncludes";
import WebBuild from "@/components/services/WebBuild";
import Faq from "@/components/services/Faq";
import Ticker from "@/components/Ticker";
import CtaBlock from "@/components/home/CtaBlock";
import { getContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Content & Video — Sydney",
  description:
    "Short-form video and content for businesses in Sydney, filmed on site and edited for you. Not open for bookings yet: register your interest.",
  alternates: { canonical: "/services" },
};

/** FAQ schema so the pricing questions can surface directly in search. */
function FaqJsonLd() {
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How fast is turnaround?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "First cuts land within 24 to 48 hours of the shoot.",
        },
      },
      {
        "@type": "Question",
        name: "Who owns the footage?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The client owns full commercial usage rights to every delivered file, in perpetuity, across organic and paid channels.",
        },
      },
      {
        "@type": "Question",
        name: "Do you travel for shoots?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "For filming and photography on site, Sydney metro is included. Regional NSW and Melbourne are quoted per trip at cost plus a half-day rate. Websites don't depend on location: we build them for businesses anywhere.",
        },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }}
    />
  );
}

/**
 * SERVICES — the Pirate Broadcast Station (Broadcast), then the website
 * cross-link, the session list, questions and register-interest. Earlier:
 * a sticky split-screen. The process pins on the left while the
 * detail scrolls on the right, then the page breaks into light-mode
 * pricing. Deliberately a different rhythm from Home and Work.
 */
export default async function ServicesPage() {
  const { services } = await getContent();
  return (
    <div className="pt-[4.5rem] md:pt-[5.6rem]">
      <FaqJsonLd />
      <Broadcast />
      <WebBuild />
      <Ticker />
      {/* Off while video is not on sale (Admin → Site copy → Video → Pricing → Show). */}
      {services.pricing.show && <PricingCards />}
      <SessionIncludes />
      <Ticker bg="var(--color-signal-red)" fg="var(--color-void)" speed={30} />
      <Faq />
      <CtaBlock section="06" cta={services.cta} />
    </div>
  );
}
