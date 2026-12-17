import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "@/lib/content";
import { publicAbn, publicEmail } from "@/lib/contact-details";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How REC ODD STUDIOS collects, uses and stores personal information under the Australian Privacy Principles.",
  alternates: { canonical: "/privacy" },
  robots: { index: false, follow: true },
};

/** TODO: replace this stub with policy text reviewed by an Australian lawyer. */
export default async function PrivacyPage() {
  const content = await getContent();
  const email = publicEmail(content.site);
  const abn = publicAbn(content.site);
  return (
    <article className="archive mx-auto max-w-[960px] px-4 pb-24 pt-[8rem] md:px-6 md:pt-[10rem]">
      <nav className="archive-tabs" aria-label="Policies">
        <Link href="/privacy" className="is-open" aria-current="page">
          FILE 01 · PRIVACY
        </Link>
        <Link href="/terms">
          FILE 02 · TERMS
        </Link>
      </nav>
      <div className="archive-sheet">
      <span className="archive-stamp" aria-hidden="true">ON FILE</span>
      <p className="t-label archive-ref">REC ODD STUDIOS · FILE 01 · THE ARCHIVE</p>
      <h1 className="t-display t-d2 archive-title">
        PRIVACY POLICY
      </h1>

      <div className="archive-body mt-10 flex flex-col gap-8 pt-8">
        <section>
          <h2 className="t-sub archive-h text-xl md:text-2xl">WHAT WE COLLECT</h2>
          <p className="t-body archive-p mt-3 text-lg">
            When you submit an enquiry we collect your name, email address, phone number
            (if you give one), business name, website or social handle, suburb and state, industry, budget band and the message you
            write. We do not collect payment details through this website.
          </p>
        </section>

        <section>
          <h2 className="t-sub archive-h text-xl md:text-2xl">HOW WE USE IT</h2>
          <p className="t-body archive-p mt-3 text-lg">
            Solely to respond to your enquiry and to quote on work. We do not sell or
            rent personal information. Enquiry data is handled in line with the
            Australian Privacy Principles under the Privacy Act 1988 (Cth).
          </p>
        </section>

        <section>
          <h2 className="t-sub archive-h text-xl md:text-2xl">ACCESS AND CORRECTION</h2>
          <p className="t-body archive-p mt-3 text-lg">
            To request access to, correction of, or deletion of information we hold
            about you,{" "}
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
