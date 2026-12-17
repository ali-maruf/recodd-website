import Link from "next/link";
import { getContent } from "@/lib/content";
import GlitchText from "@/components/GlitchText";

export default async function ServicesGrid() {
  const content = await getContent();
  const { services } = content.home;

  return (
    <section
      className="section-y bg-void"
      data-section="04"
      data-section-label="WHAT WE BUILD"
      aria-labelledby="services-title"
    >
      <div className="wrap">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="t-label mb-4 text-voltage-yellow">{services.eyebrow}</p>
            <h2
              id="services-title"
              className="t-display t-d2 text-paper"
            >
              <GlitchText text={services.title} />
            </h2>
          </div>
          <Link
            href="/websites"
            data-cursor="link"
            className="t-label shrink-0 border-b-[3px] border-voltage-yellow pb-1 text-voltage-yellow"
          >
            WHAT EVERY BUILD INCLUDES
          </Link>
        </div>

        <div className="mt-14 grid border-[3px] border-paper md:grid-cols-2 xl:grid-cols-4">
          {services.cells.map((cell, i) => (
            <Link
              key={cell.code}
              href="/websites"
              data-cursor="link"
              className={`group relative flex min-h-[19rem] flex-col justify-between bg-void p-7 transition-colors duration-150 hover:bg-voltage-yellow md:p-8
                ${i < services.cells.length - 1 ? "border-b-[3px] xl:border-b-0 xl:border-r-[3px]" : ""}
                border-paper`}
            >
              <span className="t-label text-paper/35 transition-colors group-hover:text-void/60">
                {cell.code}
              </span>
              <div>
                <h3 className="t-sub text-2xl text-paper transition-colors group-hover:text-void md:text-3xl">
                  {cell.title}
                </h3>
                <p className="t-body mt-4 text-paper/50 transition-colors group-hover:text-void/75">
                  {cell.line}
                </p>
              </div>
              <span
                className="pixel-arrow mt-8 rotate-[-90deg] text-voltage-yellow transition-colors group-hover:text-void"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
