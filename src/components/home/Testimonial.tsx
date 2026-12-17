import { getContent } from "@/lib/content";

/**
 * HOME: A CLIENT QUOTE.
 * Renders nothing unless a real quote has been entered and the section is
 * switched on (Admin → Site copy → Home → Show → Testimonial).
 */
export default async function Testimonial() {
  const content = await getContent();
  const { testimonial } = content.home;
  if (!testimonial.quote.trim() || !testimonial.business.trim()) return null;

  return (
    <section
      className="section-y border-y-[6px] border-void bg-voltage-yellow"
      data-section="08"
      data-section-label="TESTIMONIAL"
      aria-label="Client testimonial"
    >
      <figure className="wrap">
        {testimonial.label.trim() && <span className="t-label text-void/60">{testimonial.label}</span>}
        <blockquote
          className="t-sub mt-8 text-void"
          style={{ fontSize: "clamp(1.6rem, 4vw, 3.5rem)", lineHeight: 1 }}
        >
          &ldquo;{testimonial.quote}&rdquo;
        </blockquote>
        <figcaption className="mt-10 flex flex-wrap items-center gap-4 border-t-[3px] border-void pt-6">
          <span className="t-label bg-void px-3 py-2 text-voltage-yellow">{testimonial.business}</span>
          {testimonial.suburb.trim() && <span className="t-label text-void/75">{testimonial.suburb}</span>}
          {testimonial.person.trim() && <span className="t-label text-void/60">{testimonial.person}</span>}
        </figcaption>
      </figure>
    </section>
  );
}
