import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import MissionControl from "@/components/contact/MissionControl";
import GlitchText from "@/components/GlitchText";
import RegistrationMarks from "@/components/RegistrationMarks";
import { publicAbn, publicEmail, publicPhone } from "@/lib/contact-details";

export const metadata: Metadata = {
  title: "Contact — Start a Website or Content Project",
  description:
    "Enquire about a website for your business, wherever you are, from a studio based in Sydney. On-site filming: Sydney metro, with travel across NSW and VIC on request. We reply within one Australian business day.",
  alternates: { canonical: "/contact" },
};

/**
 * CONTACT — full-viewport terminal. No ticker, no scroll choreography,
 * no section counters competing for attention. One job: qualify the lead.
 */
export default async function ContactPage() {
  const content = await getContent();
  const { site, contact } = content;
  const email = publicEmail(site);
  const phone = publicPhone(site);
  const abn = publicAbn(site);

  return (
    <div className="relative min-h-[100svh] bg-void pt-[4.5rem] md:pt-[5.6rem]">
      <RegistrationMarks />

      <div className="mx-auto grid min-h-[calc(100svh-5.6rem)] max-w-[1600px] lg:grid-cols-12">
        {/* TERMINAL */}
        <section
          className="border-paper px-4 py-14 md:px-8 md:py-20 lg:col-span-8 lg:border-r-[3px]"
          data-section="01"
          data-section-label="ENQUIRY"
          aria-labelledby="contact-title"
        >
          <p className="t-label mb-5 text-signal-red">{contact.eyebrow}</p>
          <h1
            id="contact-title"
            className="t-display t-d1 text-paper"
          >
            <GlitchText text={contact.title} />
          </h1>
          <p className="t-body mt-5 max-w-lg text-lg text-paper/60">{contact.sub}</p>

          <p className="t-label mt-6 flex items-center gap-3 text-paper/60">
            <span className="factory-sign">MISSION CONTROL · 2AM</span>
            EACH FIELD YOU FILL IN POWERS UP THE STATION
          </p>
          <div className="mt-8">
            <MissionControl />
          </div>
        </section>

        {/* SIDE PANEL */}
        <aside
          className="border-t-[3px] border-paper px-4 py-14 md:px-8 md:py-20 lg:col-span-4 lg:border-t-0"
          aria-label="Direct contact details"
        >
          <h2 className="t-label mb-8 text-voltage-yellow">{contact.sidePanel.title}</h2>

          <dl className="flex flex-col gap-0 border-t-[3px] border-paper/20">
            {email && (
              <div className="border-b-[3px] border-paper/20 py-5">
                <dt className="t-label text-paper/50">EMAIL</dt>
                <dd className="mt-2">
                  <a href={`mailto:${email}`} data-cursor="link" className="t-body text-lg text-paper hover:text-voltage-yellow">
                    {email}
                  </a>
                </dd>
              </div>
            )}
            {phone && (
              <div className="border-b-[3px] border-paper/20 py-5">
                <dt className="t-label text-paper/50">PHONE</dt>
                <dd className="mt-2">
                  <a href={phone.href} data-cursor="link" className="t-body text-lg text-paper hover:text-voltage-yellow">
                    {phone.label}
                  </a>
                </dd>
              </div>
            )}

            <div className="border-b-[3px] border-paper/20 py-5">
              <dt className="t-label text-paper/50">INSTAGRAM</dt>
              <dd className="mt-2">
                <a
                  href={site.instagram}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="link"
                  className="t-body text-lg text-paper hover:text-voltage-yellow"
                >
                  {site.instagramHandle}
                </a>
              </dd>
            </div>

            <div className="border-b-[3px] border-paper/20 py-5">
              <dt className="t-label text-paper/50">TIKTOK</dt>
              <dd className="mt-2">
                <a
                  href={site.tiktok}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="link"
                  className="t-body text-lg text-paper hover:text-voltage-yellow"
                >
                  {site.tiktokHandle}
                </a>
              </dd>
            </div>

            <div className="border-b-[3px] border-paper/20 py-5">
              <dt className="t-label text-paper/50">SERVICE AREA</dt>
              <dd className="t-body mt-2 text-paper/75">{site.serviceArea}</dd>
            </div>

            <div className="py-5">
              <dt className="t-label text-paper/50">HOURS</dt>
              <dd className="t-body mt-2 text-paper/75">{site.hours}</dd>
              <dd className="t-label mt-3 text-signal-red">{contact.sidePanel.note}</dd>
            </div>
          </dl>

          {abn && <p className="t-label mt-12 text-paper/45 tnum">ABN {abn}</p>}
        </aside>
      </div>
    </div>
  );
}
