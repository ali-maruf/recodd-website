import { getContent } from "@/lib/content";
import { filledReviews, siteHost } from "@/lib/work";

/**
 * HOME: CLIENT REVIEWS.
 * Renders nothing until at least one review has its words and a name or
 * business (Admin → Site copy → Home → Reviews), and the section is
 * switched on (Home → Show → Reviews). Reviews are pasted in as the client
 * wrote them; none ship with the code.
 */
export default async function Reviews() {
  const content = await getContent();
  const { reviews } = content.home;
  const items = filledReviews(content);
  if (items.length === 0) return null;

  const layout =
    items.length === 1 ? "" : items.length === 2 ? "md:columns-2" : "md:columns-2 xl:columns-3";

  return (
    <section
      className="section-y border-y-[6px] border-void bg-voltage-yellow"
      data-section="08"
      data-section-label="REVIEWS"
      aria-labelledby="reviews-title"
    >
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            {reviews.eyebrow.trim() && <p className="t-label mb-4 text-void/60">{reviews.eyebrow}</p>}
            <h2 id="reviews-title" className="t-display t-d2 text-void">
              {reviews.title}
            </h2>
          </div>
          <p className="t-label text-void/60 tnum" aria-hidden="true">
            {String(items.length).padStart(2, "0")} {items.length === 1 ? "REVIEW" : "REVIEWS"}
          </p>
        </div>

        <div className={`mt-12 gap-8 ${layout}`}>
          {items.map((r, i) => {
            const host = siteHost(r.siteUrl);
            return (
              <figure
                key={`${r.business}-${r.person}-${i}`}
                className="hard-shadow mb-8 break-inside-avoid border-[3px] border-void bg-paper p-6 md:p-8"
              >
                <span className="t-display block text-signal-red" style={{ fontSize: "4rem", lineHeight: 0.6 }} aria-hidden="true">
                  &ldquo;
                </span>
                <blockquote
                  className={`t-body mt-2 text-void ${items.length === 1 ? "text-2xl md:text-4xl" : "text-lg md:text-xl"}`}
                >
                  {r.quote}
                </blockquote>
                <figcaption className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t-[3px] border-void pt-5">
                  {r.business.trim() && (
                    <span className="t-label bg-void px-3 py-2 text-voltage-yellow">{r.business}</span>
                  )}
                  {(r.person.trim() || r.role.trim()) && (
                    <span className="t-label text-void/75">
                      {[r.person.trim(), r.role.trim()].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {host && (
                    <a
                      href={r.siteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="link"
                      className="t-label text-void underline decoration-2 underline-offset-4"
                    >
                      {host} ↗
                    </a>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
