import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import { filledStats } from "@/lib/work";
import Hero from "@/components/home/Hero";
import StudioFloor from "@/components/home/StudioFloor";
import ProblemSection from "@/components/home/ProblemSection";
import WebsiteSection from "@/components/home/WebsiteSection";
import ServicesGrid from "@/components/home/ServicesGrid";
import PricingSection from "@/components/home/PricingSection";
import ProcessSection from "@/components/home/ProcessSection";
import SelectedWork from "@/components/home/SelectedWork";
import ScrubSection from "@/components/home/ScrubSection";
import NumbersSection from "@/components/home/NumbersSection";
import Testimonial from "@/components/home/Testimonial";
import Reviews from "@/components/home/Reviews";
import HomeFaq from "@/components/home/HomeFaq";
import CtaBlock from "@/components/home/CtaBlock";
import Ticker from "@/components/Ticker";

const TITLE = "Website Design, Sydney Based — From $1,000 | REC ODD STUDIOS";
const DESCRIPTION =
  "Sydney-based studio building websites for businesses in Australia and around the world. From $1,000 AUD for 3–5 pages, with copywriting included. Get a quote from REC ODD STUDIOS.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  // Set in full: a page's openGraph replaces the layout's rather than merging.
  openGraph: { type: "website", locale: "en_AU", siteName: "REC ODD STUDIOS", title: TITLE, description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

/**
 * HOME — website-first and short: what it is, three sites to look at, the
 * price, how it runs, what every build includes, three questions, and how
 * to start. The longer case for a website is on /websites.
 *
 * Each optional section has a switch (Admin → Site copy → Home → Show). The
 * problem cards and the pinned video scroll are switched off, not removed.
 * The proof sections also stay hidden while they are empty, so the page
 * never shows a blank rail or a statistic nobody has earned yet.
 */
export default async function HomePage() {
  const content = await getContent();
  const { show } = content.home;

  return (
    <>
      <Hero />
      <Ticker />
      {show.work && <SelectedWork />}
      {show.problem && <ProblemSection />}
      <PricingSection />
      <StudioFloor />
      <ProcessSection />
      <WebsiteSection />
      {show.whatWeBuild && <ServicesGrid />}
      {show.video && (
        <>
          <Ticker bg="var(--color-voltage-yellow)" fg="var(--color-void)" speed={44} />
          <ScrubSection />
        </>
      )}
      {show.numbers && filledStats(content).length > 0 && <NumbersSection />}
      {show.reviews && <Reviews />}
      {show.testimonial && <Testimonial />}
      {show.faq && <HomeFaq />}
      <CtaBlock section="07" />
    </>
  );
}
