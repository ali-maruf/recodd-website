import QuoteForm from "@/components/landing/QuoteForm";
import StickyQuoteBar from "@/components/landing/StickyQuoteBar";
import ProfitCalculator from "@/components/landing/ProfitCalculator";
import { getContent } from "@/lib/content";
import { publicEmail, publicPhone } from "@/lib/contact-details";
import { timelineNote } from "@/lib/timeline";

export const dynamic = "force-static";

/** A dialogue box with its name plate. The plate is decoration; the heading inside is the real one. */
function Panel({
  tab,
  id,
  labelledBy,
  className = "",
  children,
}: {
  tab: string;
  id?: string;
  labelledBy: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`g-panel scroll-mt-24 ${className}`} aria-labelledby={labelledBy}>
      <span className="g-tab" aria-hidden="true">
        {tab}
      </span>
      {children}
    </section>
  );
}

function Heading({ children, id }: { children: React.ReactNode; id: string }) {
  return (
    <h2 id={id} className="g-title text-3xl md:text-4xl">
      {children}
    </h2>
  );
}

/**
 * /book — the conversion page, staged as a walk through a pixel garden.
 *
 * Written for a busy owner who found us through an ad: the form first,
 * then prices in the open, what happens next and three questions. Each part
 * is a dialogue box over the garden (see the landing layout), named the way
 * a game names its menus. The words inside are plain and are all editable
 * in Admin → Site copy → Quote page; only the name plates are fixed here.
 */
export default async function BookPage() {
  const content = await getContent();
  const { landing, website, websites, site } = content;
  const proof = landing.proof;
  const phone = publicPhone(site);
  const email = publicEmail(site);
  // The calculator prices against the flagged build, or the first one-off.
  const build = website.tiers.find((t) => t.flag) ?? website.tiers.find((t) => t.period !== "/MO") ?? website.tiers[0];
  const builds = website.tiers.filter((t) => t.period !== "/MO");
  const monthly = website.tiers.filter((t) => t.period === "/MO");

  return (
    <>
      {/* ---------------------------------------------- TITLE + FORM */}
      {/* The form is the first thing on the page, straight under the title. */}
      <section className="g-panel" aria-labelledby="title">
        <span className="g-tab" aria-hidden="true">
          Start
        </span>
        <p className="g-small text-[var(--g-pink)]">{landing.hero.eyebrow}</p>
        <h1 id="title" className="g-title mt-3 text-4xl sm:text-5xl md:text-6xl">
          {landing.hero.headline}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-[var(--g-ink)] md:text-xl">{landing.hero.sub}</p>
        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
          {landing.hero.trust.map((t) => (
            <li key={t} className="g-pixel flex items-center gap-2 text-base text-[var(--g-leaf)]">
              <span aria-hidden="true">✿</span>
              {t}
            </li>
          ))}
        </ul>
      </section>

      <Panel tab="Quest" id="quote" labelledBy="quote-form-h">
        <h2 id="quote-form-h" className="g-title mb-6 text-2xl md:text-3xl">
          {landing.form.title}
        </h2>
        <QuoteForm />
      </Panel>

      {/* ---------------------------------------------- PROBLEM */}
      {/* Off by default (Admin → Site copy → Quote page → Problems section → Show):
          this page is for getting a price; the case for a website is on /websites. */}
      {landing.problem.show && (
        <Panel tab="Trouble" labelledBy="problem">
          <Heading id="problem">{landing.problem.title}</Heading>
          <ul className="mt-6 flex flex-col gap-3">
            {landing.problem.items.map((item) => (
              <li key={item} className="flex items-start gap-3 text-lg">
                <span className="g-dot" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <p className="g-pixel mt-6 text-xl text-[var(--g-pink)]">{landing.problem.closer}</p>
        </Panel>
      )}

      {/* ---------------------------------------------- GAINS */}
      {/* Off by default, same switch under Benefit cards. */}
      {landing.gains.show && (
        <Panel tab="Perks" labelledBy="gains">
          <Heading id="gains">{landing.gains.title}</Heading>
          <p className="mt-4 text-lg leading-relaxed">{landing.gains.sub}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {landing.gains.items.map((g) => (
              <div key={g.n} className="g-item">
                <span className="g-pixel text-2xl text-[var(--g-pink)]">{g.n}</span>
                <h3 className="g-pixel mt-2 text-xl">{g.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--g-ink-soft)]">{g.line}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* ---------------------------------------------- CALCULATOR */}
      {/* Off by default (Admin → Site copy → Quote page → Calculator → Show):
          it works from the visitor's own estimates, which reads as a forecast.
          It keeps the studio's dark styling, so it sits on a plum card. */}
      {build && landing.calculator.show && (
        <Panel tab="Sums" labelledBy="calc">
          <Heading id="calc">{landing.calculator.title}</Heading>
          <p className="mt-4 text-lg leading-relaxed">{landing.calculator.sub}</p>
          <div className="mt-6 bg-[var(--g-ink)] p-4 text-paper">
            <ProfitCalculator copy={landing.calculator} buildPrice={build.price} buildName={build.name} />
          </div>
        </Panel>
      )}

      {/* ---------------------------------------------- PRICING */}
      <Panel tab="Shop" id="pricing" labelledBy="pricing-h">
        <Heading id="pricing-h">{landing.pricing.title}</Heading>
        <p className="mt-4 text-lg leading-relaxed">{landing.pricing.sub}</p>

        <div className={`mt-8 grid gap-5 ${builds.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {builds.map((tier) => {
            const featured = Boolean(tier.flag);
            return (
              <div key={tier.name} className={`g-item ${featured ? "g-item-best" : ""}`}>
                {featured && (
                  <span className="g-small mb-3 w-fit border-[3px] border-[var(--g-ink)] bg-[var(--g-gold)] px-2 py-1.5 text-[var(--g-ink)]">
                    ★ {tier.flag}
                  </span>
                )}
                <h3 className="g-title text-2xl">{tier.name}</h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--g-ink-soft)]">{tier.line}</p>
                <p className="mt-5 flex items-center gap-2.5">
                  <span className="g-coin text-3xl" aria-hidden="true" />
                  {/* Prices must never be ambiguous: the display face, not the pixel
                      one, whose 5 reads as an 8 at a glance. */}
                  <span className="t-sub text-4xl tnum">${tier.price.toLocaleString("en-AU")}</span>
                  <span className="g-small text-[var(--g-ink-soft)]">one-off</span>
                </p>
                <ul className="mt-5 flex flex-1 flex-col gap-2.5">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-base">
                      <span className="g-dot" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
                <a href="#quote" className={`g-btn mt-6 w-full ${featured ? "" : "g-btn-quiet"}`}>
                  {landing.hero.primaryCta}
                </a>
              </div>
            );
          })}
        </div>

        {monthly.map((tier) => (
          <div key={tier.name} className="g-item mt-5">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div>
                <span className="g-small text-[var(--g-leaf)]">Optional add-on</span>
                <h3 className="g-title mt-1.5 text-xl">{tier.name}</h3>
              </div>
              <p className="flex items-center gap-2.5">
                <span className="g-coin text-2xl" aria-hidden="true" />
                <span className="t-sub text-3xl tnum">${tier.price.toLocaleString("en-AU")}</span>
                <span className="g-small text-[var(--g-ink-soft)]">per month</span>
              </p>
            </div>
            <p className="mt-3 text-base leading-relaxed text-[var(--g-ink-soft)]">
              {tier.line} {tier.features.join(" · ")}
            </p>
          </div>
        ))}

        {landing.pricing.note.trim() && <p className="mt-6 text-base text-[var(--g-ink-soft)]">{landing.pricing.note}</p>}
        {timelineNote(content) && <p className="mt-3 text-base text-[var(--g-ink-soft)]">{timelineNote(content)}</p>}
      </Panel>

      {/* ---------------------------------------------- STEPS */}
      <Panel tab="Quest log" labelledBy="steps">
        <Heading id="steps">{landing.steps.title}</Heading>
        <ol className="mt-7 flex flex-col gap-5">
          {landing.steps.items.map((s) => (
            <li key={s.n} className="flex items-start gap-4">
              <span className="g-pixel flex h-12 w-12 shrink-0 items-center justify-center border-[3px] border-[var(--g-ink)] bg-[var(--g-pink)] text-2xl text-white">
                {s.n}
              </span>
              <div>
                <h3 className="g-pixel text-xl">{s.title}</h3>
                <p className="mt-1.5 text-base leading-relaxed text-[var(--g-ink-soft)]">{s.line}</p>
              </div>
            </li>
          ))}
        </ol>
      </Panel>

      {/* ---------------------------------------------- VALUE */}
      <Panel tab="Items" labelledBy="value">
        <Heading id="value">{landing.value.title}</Heading>
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          {landing.value.items.map((v) => (
            <div key={v.n} className="g-item">
              <span className="g-pixel text-2xl text-[var(--g-pink)]">{v.n}</span>
              <h3 className="g-pixel mt-2 text-xl">{v.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-[var(--g-ink-soft)]">{v.line}</p>
            </div>
          ))}
        </div>
      </Panel>

      {/* ---------------------------------------------- PROOF */}
      {/* Hidden until a real website client quote is added in admin. */}
      {proof.quote.trim() && (
        <Panel tab="Guestbook" labelledBy="proof">
          <Heading id="proof">{proof.title}</Heading>
          <figure className="mt-6 border-l-[6px] border-[var(--g-pink)] pl-5">
            <blockquote className="text-xl leading-relaxed md:text-2xl">&ldquo;{proof.quote}&rdquo;</blockquote>
            <figcaption className="mt-4 text-base text-[var(--g-ink-soft)]">
              {[proof.person, proof.business, proof.suburb].filter(Boolean).join(" — ")}
            </figcaption>
          </figure>
        </Panel>
      )}

      {/* ---------------------------------------------- FAQ */}
      <Panel tab="Help" labelledBy="faq">
        <Heading id="faq">{landing.faq.title}</Heading>
        <div className="mt-6">
          {/* Three only: how long, who owns it, hosting. The rest are on /websites. */}
          {websites.faq.slice(1, 4).map((item) => (
            /* <details> so it works with no JavaScript and reads correctly
               to a screen reader. */
            <details key={item.q} className="g-faq border-b-[3px] border-[var(--g-line)] py-4 last:border-b-0">
              <summary className="g-pixel text-lg md:text-xl">{item.q}</summary>
              <p className="mt-3 text-base leading-relaxed text-[var(--g-ink-soft)]">{item.a}</p>
            </details>
          ))}
        </div>
      </Panel>

      {/* ---------------------------------------------- CLOSE */}
      <Panel tab="Save point" labelledBy="quote-h">
        <Heading id="quote-h">{landing.cta.title}</Heading>
        <p className="mt-4 text-lg leading-relaxed">{landing.cta.sub}</p>
        <a href="#quote" className="g-btn mt-7">
          {landing.hero.primaryCta}
        </a>

        <dl className="mt-8 flex flex-col gap-4">
          {phone && (
            <div>
              <dt className="g-small text-[var(--g-ink-soft)]">Call us</dt>
              <dd>
                <a href={phone.href} className="g-pixel inline-block py-2 text-2xl text-[var(--g-pink)]">
                  {phone.label}
                </a>
              </dd>
            </div>
          )}
          {email && (
            <div>
              <dt className="g-small text-[var(--g-ink-soft)]">Email us</dt>
              <dd>
                <a href={`mailto:${email}`} className="inline-block py-2 text-lg underline-offset-4 hover:underline">
                  {email}
                </a>
              </dd>
            </div>
          )}
          <div>
            <dt className="g-small text-[var(--g-ink-soft)]">{landing.areaLabel}</dt>
            <dd className="mt-1 text-lg">{site.serviceArea}</dd>
          </div>
        </dl>
      </Panel>

      <StickyQuoteBar label={landing.hero.primaryCta} />
    </>
  );
}
