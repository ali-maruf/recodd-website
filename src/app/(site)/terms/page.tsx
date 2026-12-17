import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "@/lib/content";
import { publicAbn, publicEmail } from "@/lib/contact-details";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "Engagement terms for REC ODD STUDIOS website builds and video plans, including payment, usage rights, revisions and cancellation.",
  alternates: { canonical: "/terms" },
  robots: { index: false, follow: true },
};

/** TODO: replace this stub with terms reviewed by an Australian lawyer. */
export default async function TermsPage() {
  const content = await getContent();
  const email = publicEmail(content.site);
  const abn = publicAbn(content.site);
  return (
    <article className="archive mx-auto max-w-[960px] px-4 pb-24 pt-[8rem] md:px-6 md:pt-[10rem]">
      <nav className="archive-tabs" aria-label="Policies">
        <Link href="/privacy">
          FILE 01 · PRIVACY
        </Link>
        <Link href="/terms" className="is-open" aria-current="page">
          FILE 02 · TERMS
        </Link>
      </nav>
      <div className="archive-sheet">
      <span className="archive-stamp" aria-hidden="true">ON FILE</span>
      <p className="t-label archive-ref">REC ODD STUDIOS · FILE 02 · THE ARCHIVE</p>
      <h1 className="t-display t-d2 archive-title">
        TERMS
      </h1>

      <div className="archive-body mt-10 flex flex-col gap-8 pt-8">
        <section>
          <h2 className="t-sub archive-h text-xl md:text-2xl">WEBSITE BUILDS</h2>
          <p className="t-body archive-p mt-3 text-lg">
            Builds are a fixed price in Australian dollars, quoted before work
            starts. Payment is due after the client has seen the preview of the
            website. The site, the domain, the content and the images are the
            client&rsquo;s. The maintenance plan is optional and billed monthly.
          </p>
        </section>

        <section>
          <h2 className="t-sub archive-h text-xl md:text-2xl">VIDEO PLANS</h2>
          <p className="t-body archive-p mt-3 text-lg">
            All plans are monthly, billed in advance, in Australian dollars.
            A three month minimum applies, after which the plan runs month to
            month with 30 days&rsquo; written notice to cancel.
          </p>
        </section>

        <section>
          <h2 className="t-sub archive-h text-xl md:text-2xl">USAGE RIGHTS</h2>
          <p className="t-body archive-p mt-3 text-lg">
            On payment of each monthly invoice, the client receives full commercial
            usage rights to delivered files in perpetuity. REC ODD STUDIOS retains
            the right to display the work in its own portfolio unless the client
            requests otherwise in writing.
          </p>
        </section>

        <section>
          <h2 className="t-sub archive-h text-xl md:text-2xl">REVISIONS AND TRAVEL</h2>
          <p className="t-body archive-p mt-3 text-lg">
            Two revision rounds are included per delivered video. Sydney metro travel
            is included; regional NSW and Victoria are quoted per trip. For enquiries,{" "}
            {email ? (
              <a href={`mailto:${email}`} className="archive-link underline">
                email {email}
              </a>
            ) : (
              <a href="/contact" className="archive-link underline">
                use the contact page
              </a>
            )}
            .{abn && ` ABN ${abn}.`}
          </p>
        </section>
      </div>
      </div>
    </article>
  );
}
