import Link from "next/link";
import { getContent } from "@/lib/content";
import Wordmark from "./Wordmark";
import { publicAbn, publicEmail, publicPhone } from "@/lib/contact-details";
import { timelineNote } from "@/lib/timeline";

export default async function Footer() {
  const content = await getContent();
  const { site, nav, footer } = content;
  const email = publicEmail(site);
  const phone = publicPhone(site);
  const abn = publicAbn(site);

  return (
    <footer className="border-t-[6px] border-paper bg-void">
      <div className="mx-auto grid max-w-[1600px] gap-10 px-4 py-14 md:grid-cols-12 md:px-6">
        <div className="md:col-span-5">
          <Wordmark size={1.1} className="text-paper" />
          <p className="t-body mt-6 max-w-sm text-paper/55">
            {site.shortDescription}
          </p>
          <p className="t-label mt-3 max-w-sm leading-relaxed text-paper/45">{timelineNote(content)}</p>
          <p className="t-label mt-6 text-paper/35">{site.serviceArea}</p>
        </div>

        <nav className="md:col-span-3" aria-label="Footer">
          <h2 className="t-label mb-5 text-voltage-yellow">INDEX</h2>
          <ul className="footer-links flex flex-col gap-3">
            <li>
              <Link href="/" className="t-label text-paper/70 hover:text-voltage-yellow" data-cursor="link">
                HOME
              </Link>
            </li>
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="t-label text-paper/70 hover:text-voltage-yellow"
                  data-cursor="link"
                >
                  {n.label}
                </Link>
              </li>
            ))}
            {footer.legal.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="t-label text-paper/35 hover:text-voltage-yellow"
                  data-cursor="link"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-4">
          <h2 className="t-label mb-5 text-voltage-yellow">CONTACT</h2>
          <ul className="footer-links flex flex-col gap-3">
            <li>
              <Link href={site.navCta.href} className="t-label text-voltage-yellow hover:text-paper" data-cursor="link">
                {site.navCta.label} ↗
              </Link>
            </li>
            {email && (
              <li>
                <a href={`mailto:${email}`} className="t-label text-paper/70 hover:text-voltage-yellow" data-cursor="link">
                  {email}
                </a>
              </li>
            )}
            {phone && (
              <li>
                <a href={phone.href} className="t-label text-paper/70 hover:text-voltage-yellow" data-cursor="link">
                  {phone.label}
                </a>
              </li>
            )}
            <li>
              <a
                href={site.instagram}
                className="t-label text-paper/70 hover:text-voltage-yellow"
                target="_blank"
                rel="noreferrer"
                data-cursor="link"
              >
                INSTAGRAM {site.instagramHandle}
              </a>
            </li>
            <li>
              <a
                href={site.tiktok}
                className="t-label text-paper/70 hover:text-voltage-yellow"
                target="_blank"
                rel="noreferrer"
                data-cursor="link"
              >
                TIKTOK {site.tiktokHandle}
              </a>
            </li>
            <li className="t-label text-paper/35">{site.hours}</li>
          </ul>
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t-[3px] border-paper/20 px-4 pb-28 pt-6 md:flex-row md:items-center md:justify-between md:px-6 lg:pb-6">
        {/* Only show an ABN once a real one is entered (11 digits). */}
        {abn ? <span className="t-label text-paper/45 tnum">ABN {abn}</span> : <span />}
        <span className="t-label text-paper/45">
          © {new Date().getFullYear()} {site.name}
        </span>
        <span className="t-pixel text-voltage-yellow" style={{ fontSize: "0.7rem" }}>
          {footer.madeIn}
        </span>
      </div>
    </footer>
  );
}
