import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Wordmark from "@/components/Wordmark";
import AmbientControls from "@/components/AmbientControls";
import GardenScene from "@/components/landing/GardenScene";
import { ContentProvider } from "@/components/ContentProvider";
import { getContent } from "@/lib/content";
import { publicEmail, publicPhone } from "@/lib/contact-details";

/** The browser's own bars take the garden's cream, not the studio's black. */
export const viewport: Viewport = {
  themeColor: "#fff7e6",
};

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return {
    metadataBase: new URL(site.url),
    title: "Get a website quote — built in Sydney, standard sites live within a week",
    description:
      "We write, design and build fast websites for businesses in Australia and around the world. Three to five pages for $1,000 AUD. Fixed price, and the site is yours to keep.",
    alternates: { canonical: "/book" },
    openGraph: {
      type: "website",
      locale: "en_AU",
      siteName: site.name,
      title: "Get a website quote",
      description: "Written, designed and built in Sydney. Standard sites live within a week once your content is ready. Fixed price, yours to keep.",
      url: `${site.url}/book`,
    },
  };
}

/**
 * The Quote page runs its own shell, and its own world: a bright pixel
 * garden with one cherry tree, where the rest of the site is a black studio.
 * No boot sequence, no custom cursor, no HUD, no smooth-scroll hijacking and
 * no film grain: the job here is to be understood and to take an enquiry,
 * and to feel like stepping into a game while doing it.
 *
 * The garden is a fixed backdrop (GardenScene), with the area's name plate
 * and a game of Snake on it; the page is a column of dialogue boxes over it. Styles live under ".garden" in globals.css.
 */
export default async function LandingLayout({ children }: { children: React.ReactNode }) {
  const content = await getContent();
  const phone = publicPhone(content.site);
  const email = publicEmail(content.site);

  return (
    <ContentProvider content={content}>
      <div className="garden">
        <a href="#main" className="skip-link">
          Skip to content
        </a>

        <GardenScene />

        <header className="sticky top-0 z-50 border-b-4 border-[var(--g-ink)] bg-[var(--g-cream)]">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-3 py-2 md:px-6">
            <Link
              href="/"
              className="inline-flex items-center py-1 text-[var(--g-ink)]"
              aria-label={`${content.site.name} home`}
            >
              <Wordmark size={0.6} />
            </Link>
            <div className="flex items-center gap-3 md:gap-4">
              <AmbientControls skin="garden" />
              {phone && (
                <a href={phone.href} className="g-pixel hidden py-3 text-lg text-[var(--g-ink)] underline-offset-4 hover:underline sm:block">
                  {phone.label}
                </a>
              )}
              <a href="#quote" className="g-btn g-btn-small">
                Get a quote
              </a>
            </div>
          </div>
        </header>

        <div className="g-column">
          <main id="main" className="contents">
            {children}
          </main>

          <footer className="g-panel">
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <Wordmark size={0.6} className="text-[var(--g-ink)]" />
              {/* Generous vertical padding: these are small links, and they are
                  the ones an older visitor is most likely to tap. */}
              <div className="flex flex-col text-base text-[var(--g-ink-soft)]">
                {email && (
                  <a href={`mailto:${email}`} className="py-2.5 hover:text-[var(--g-pink)]">
                    {email}
                  </a>
                )}
                {phone && (
                  <a href={phone.href} className="py-2.5 hover:text-[var(--g-pink)]">
                    {phone.label}
                  </a>
                )}
                <span className="py-2.5">{content.site.serviceArea}</span>
              </div>
              <div className="flex flex-col text-base font-semibold text-[var(--g-ink)]">
                <Link href="/" className="py-2.5 underline-offset-4 hover:text-[var(--g-pink)] hover:underline">
                  Main site
                </Link>
                <Link href="/websites" className="py-2.5 underline-offset-4 hover:text-[var(--g-pink)] hover:underline">
                  What a build includes
                </Link>
                <Link href="/privacy" className="py-2.5 underline-offset-4 hover:text-[var(--g-pink)] hover:underline">
                  Privacy
                </Link>
                <Link href="/terms" className="py-2.5 underline-offset-4 hover:text-[var(--g-pink)] hover:underline">
                  Terms
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </ContentProvider>
  );
}
