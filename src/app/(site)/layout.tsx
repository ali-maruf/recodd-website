import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import HUD from "@/components/HUD";
import FXOverlay from "@/components/FXOverlay";
import SmoothScroll from "@/components/SmoothScroll";
import PageTransition from "@/components/PageTransition";
import SectionCounter from "@/components/SectionCounter";
import MobileQuoteBar from "@/components/MobileQuoteBar";
import { ContentProvider } from "@/components/ContentProvider";
import { getContent } from "@/lib/content";
import { resolveReel } from "@/lib/reel";
import { publicEmail, publicPhone } from "@/lib/contact-details";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return {
    metadataBase: new URL(site.url),
    title: {
      default: `${site.name} — Website Design, Built in Sydney`,
      template: `%s — ${site.name}`,
    },
    description:
      "Sydney-based studio building websites for businesses in Australia and around the world. Phone-first sites, three to five pages for $1,000 with copywriting included, live within a week once your content is ready. Fixed price and yours to keep.",
    keywords: [
      "website design Australia",
      "website design Sydney",
      "web design for small business Australia",
      "small business website build Australia",
      "fixed price website Australia",
      "short-form video Sydney",
    ],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "en_AU",
      siteName: site.name,
      title: `${site.name} — We Build the Oddest Websites`,
      description: site.shortDescription,
      url: site.url,
    },
    twitter: {
      card: "summary_large_image",
      title: `${site.name} — We Build the Oddest Websites`,
      description: site.shortDescription,
    },
    robots: { index: true, follow: true },
  };
}

/** LocalBusiness + VideoObject schema for Australian local search. */
async function JsonLd() {
  const content = await getContent();
  const { site } = content;
  const reel = resolveReel(content.home.hero.reel);
  const abs = (u: string) => (u.startsWith("http") ? u : `${site.url}${u}`);

  const graph: Record<string, unknown>[] = [
    {
      "@type": ["LocalBusiness", "ProfessionalService"],
      "@id": `${site.url}/#business`,
      name: site.name,
      description: site.shortDescription,
      url: site.url,
      // Only details that are real and switched on are handed to search engines.
      ...(publicEmail(site) ? { email: publicEmail(site) } : {}),
      ...(publicPhone(site) ? { telephone: publicPhone(site)!.label } : {}),
      priceRange: "$$",
      currenciesAccepted: "AUD",
      address: {
        "@type": "PostalAddress",
        addressLocality: site.baseCity,
        addressRegion: site.baseState,
        addressCountry: "AU",
      },
      // Websites are built for businesses anywhere; the studio itself (the
      // address above) is in Sydney.
      areaServed: [{ "@type": "Country", name: "Australia" }, { "@type": "Place", name: "Worldwide" }],
      sameAs: [site.instagram, site.tiktok],
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "17:30",
      },
      makesOffer: [...content.website.tiers, ...(content.services.pricing.show ? content.services.pricing.tiers : [])].map((t) => ({
        "@type": "Offer",
        name: t.name,
        price: t.price,
        priceCurrency: "AUD",
        description: t.line,
      })),
    },
  ];

  // The hero backdrop is an animation now, not a showreel, so no VideoObject
  // is claimed. Set this to true if a real showreel returns to the hero.
  const heroIsShowreel = false;
  if (heroIsShowreel && reel.kind !== "none") {
    graph.push({
      "@type": "VideoObject",
      "@id": `${site.url}/#showreel`,
      name: `${site.name} Showreel`,
      description:
        "Short-form video from REC ODD STUDIOS, Sydney.",
      ...(reel.poster ? { thumbnailUrl: abs(reel.poster) } : {}),
      uploadDate: "2025-01-01",
      ...(reel.kind === "file" ? { contentUrl: abs(reel.src) } : {}),
      ...(reel.kind === "youtube" ? { embedUrl: `https://www.youtube.com/embed/${reel.id}` } : {}),
      publisher: { "@id": `${site.url}/#business` },
    });
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const content = await getContent();

  return (
    <ContentProvider content={content}>
      <div className="site-shell">
      {await JsonLd()}
      <a href="#main" className="skip-link">
        SKIP TO CONTENT
      </a>

      {/* Native scrolling and the native cursor: SmoothScroll only reports
          scroll direction now, and the pixel reticle (CustomCursor) is off. */}
      <SmoothScroll />
      <PageTransition />
      <FXOverlay />
      <HUD />
      <SectionCounter />

      <Nav />
      <main id="main">{children}</main>
      <Footer />
      <MobileQuoteBar label={content.site.navCta.label} href={content.site.navCta.href} />
      </div>
    </ContentProvider>
  );
}
