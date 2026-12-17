import Image from "next/image";

/**
 * The home page's one picture: a small-business site drawn as a blueprint,
 * on a desktop and a phone at once, with the three questions every build has
 * to answer pinned to the parts that answer them.
 *
 * It is a drawing, and says so. Once real screenshots are uploaded (Admin →
 * Site copy → Website prices & offer → Mock) they replace the drawing and the
 * caption changes to the label entered there.
 *
 * Pure CSS: the blocks draw in once, in order, and stay put. No script.
 */
export default function SiteComposition({
  url,
  image,
  imageMobile,
  label,
  priority = false,
  entrance = false,
  className = "",
}: {
  url: string;
  image?: string;
  imageMobile?: string;
  label?: string;
  /** Load the screenshots straight away: set where this sits in the first screen. */
  priority?: boolean;
  /** Play the hero reveal: the desktop shutters open, then the phone lands. */
  entrance?: boolean;
  className?: string;
}) {
  const real = Boolean(image);
  const b = (i: number) => ({ "--i": i }) as React.CSSProperties;

  return (
    <figure className={`site-comp relative ${entrance ? "site-comp-enter" : ""} ${className}`}>
      <div className="relative pb-10 pr-[14%] sm:pr-[18%]">
        {/* DESKTOP */}
        <div className="sc-desk border-[3px] border-paper bg-void hard-shadow-red">
          <div className="flex items-center gap-3 border-b-[3px] border-paper px-3 py-2">
            <span className="flex gap-1.5" aria-hidden="true">
              <i className="block h-2.5 w-2.5 bg-signal-red" />
              <i className="block h-2.5 w-2.5 bg-voltage-yellow" />
              <i className="block h-2.5 w-2.5 bg-paper/40" />
            </span>
            <span className="t-label flex min-w-0 flex-1 items-center gap-2 border-[2px] border-paper/25 px-2 py-1 text-paper/60">
              <span className="hidden text-paper/30 sm:inline">HTTPS://</span>
              <span className="truncate">{url}</span>
            </span>
          </div>

          {real ? (
            <Image
              src={image!}
              alt={label || "Screenshot of a website on a desktop screen"}
              width={1200}
              height={800}
              sizes="(max-width: 1024px) 80vw, 40vw"
              priority={priority}
              className="block h-auto w-full"
            />
          ) : (
            <div className="relative grid gap-3 p-3 sm:gap-4 sm:p-5" aria-hidden="true">
              {/* nav */}
              <div className="sc-b flex items-center justify-between" style={b(0)}>
                <span className="block h-3 w-16 bg-paper/85" />
                <span className="flex items-center gap-2">
                  <span className="hidden h-1.5 w-8 bg-paper/25 sm:block" />
                  <span className="hidden h-1.5 w-8 bg-paper/25 sm:block" />
                  <span className="block h-4 w-12 bg-voltage-yellow" />
                </span>
              </div>

              {/* hero */}
              <div className="grid grid-cols-[1.25fr_1fr] gap-3 sm:gap-4">
                <div className="flex flex-col justify-center gap-2">
                  <span className="sc-b block h-4 w-11/12 bg-paper/90 sm:h-5" style={b(1)} />
                  <span className="sc-b block h-4 w-3/5 bg-paper/90 sm:h-5" style={b(2)} />
                  <span className="sc-b mt-1 block h-1.5 w-full bg-paper/20" style={b(3)} />
                  <span className="sc-b block h-1.5 w-4/5 bg-paper/20" style={b(3)} />
                  <span className="sc-b t-label mt-2 w-fit bg-signal-red px-3 py-2 text-paper" style={b(4)}>
                    BOOK
                  </span>
                </div>
                <div className="sc-b sc-hatch border-[2px] border-voltage-yellow" style={{ ...b(2), aspectRatio: "4 / 3" }} />
              </div>

              {/* price rows */}
              <div className="sc-b grid grid-cols-3 gap-2 border-t-[2px] border-paper/15 pt-3 sm:gap-3" style={b(5)}>
                {[0, 1, 2].map((n) => (
                  <span key={n} className="flex items-center justify-between border-[2px] border-paper/20 px-2 py-2">
                    <span className="block h-1.5 w-1/2 bg-paper/30" />
                    <span className="block h-2.5 w-5 bg-voltage-yellow/90" />
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* PHONE */}
        <div className="sc-phone absolute bottom-0 right-0 w-[30%] min-w-[6.5rem] max-w-[11rem] border-[3px] border-paper bg-void hard-shadow-yellow">
          <div className="flex justify-center border-b-[3px] border-paper py-1.5" aria-hidden="true">
            <span className="block h-1 w-8 bg-paper/50" />
          </div>
          {imageMobile ? (
            <Image
              src={imageMobile}
              alt={label ? `${label}, on a phone` : "Screenshot of the same website on a phone"}
              width={390}
              height={780}
              sizes="11rem"
              priority={priority}
              className="block h-auto w-full"
            />
          ) : (
            <div className="grid gap-2 p-2 sm:p-2.5" aria-hidden="true">
              <div className="sc-b flex items-center justify-between" style={b(6)}>
                <span className="block h-2 w-8 bg-paper/85" />
                <span className="block h-2 w-3 bg-paper/40" />
              </div>
              <span className="sc-b sc-hatch block border-[2px] border-voltage-yellow" style={{ ...b(7), aspectRatio: "5 / 4" }} />
              <span className="sc-b block h-2.5 w-11/12 bg-paper/90" style={b(8)} />
              <span className="sc-b block h-2.5 w-2/3 bg-paper/90" style={b(8)} />
              <span className="sc-b block h-1 w-full bg-paper/20" style={b(9)} />
              <span className="sc-b flex items-center justify-between border-[2px] border-paper/20 px-1.5 py-1.5" style={b(9)}>
                <span className="block h-1 w-1/2 bg-paper/30" />
                <span className="block h-2 w-4 bg-voltage-yellow/90" />
              </span>
              <span className="sc-b t-label block bg-signal-red py-2 text-center text-paper" style={b(10)}>
                BOOK
              </span>
            </div>
          )}
        </div>

        {/* The three questions, pinned to the drawing. */}
        {!real && (
          <ul className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden="true">
            <li className="sc-tag absolute left-[-0.75rem] top-[34%]" style={b(11)}>01 WHAT YOU DO</li>
            <li className="sc-tag absolute bottom-[4.25rem] left-[22%]" style={b(12)}>02 WHAT IT COSTS</li>
            <li className="sc-tag absolute bottom-[-0.25rem] right-[3%]" style={b(13)}>03 HOW TO BOOK</li>
          </ul>
        )}
      </div>

      <figcaption className="sc-cap t-label mt-5 flex items-start gap-3 leading-relaxed text-paper/60">
        <span className="mt-[0.3em] block h-2 w-2 shrink-0 bg-voltage-yellow" aria-hidden="true" />
        {real
          ? <span>{label || "A site we built"}</span>
          : <span>Illustrative layout, not a client site. Every build answers three things: what you do, what it costs, how to book.</span>}
      </figcaption>
    </figure>
  );
}
