"use client";

import { useEffect, useRef, useState } from "react";
import { useContent } from "@/components/ContentProvider";

/**
 * Sticky split-screen: a pinned pixel stepper on the left, detail panels
 * scrolling on the right. This is the structural signature of /services —
 * no other page uses it.
 */
export default function ProcessSplit() {
  const content = useContent();
  const { process } = content.services;
  const [active, setActive] = useState(0);
  const panels = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!top) return;
        const i = panels.current.indexOf(top.target as HTMLDivElement);
        if (i >= 0) setActive(i);
      },
      { rootMargin: "-40% 0px -40% 0px", threshold: [0, 0.2, 0.6] }
    );

    panels.current.forEach((p) => p && io.observe(p));
    return () => io.disconnect();
  }, []);

  return (
    <section
      className="relative bg-void"
      data-section="01"
      data-section-label="PROCESS"
      aria-labelledby="process-title"
    >
      <div className="mx-auto grid max-w-[1600px] md:grid-cols-12">
        {/* LEFT — pinned stepper */}
        <div className="md:col-span-5 lg:col-span-4">
          <div className="md:sticky md:top-[5.6rem] md:h-[calc(100svh-5.6rem)] md:overflow-hidden border-paper px-4 py-10 md:border-r-[3px] md:px-6 md:py-14">
            <p className="t-label mb-4 text-signal-red">{content.services.eyebrow}</p>
            <h1
              id="process-title"
              className="t-display text-paper"
              style={{ fontSize: "clamp(2rem, 4.2vw, 3.4rem)" }}
            >
              {content.services.title}
            </h1>
            <p className="t-body mt-4 max-w-sm text-paper/55">{content.services.sub}</p>

            <ol className="mt-10 flex flex-col gap-0 border-t-[3px] border-paper/20 md:mt-14">
              {process.map((p, i) => {
                const on = i === active;
                return (
                  <li key={p.step} className="border-b-[3px] border-paper/20">
                    <button
                      type="button"
                      data-cursor="link"
                      onClick={() =>
                        panels.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" })
                      }
                      className="flex w-full items-center gap-5 py-5 text-left"
                      aria-current={on ? "step" : undefined}
                    >
                      {/* Pixel step marker */}
                      <span
                        className="block shrink-0 transition-colors"
                        style={{
                          width: 20,
                          height: 20,
                          background: on
                            ? "var(--color-voltage-yellow)"
                            : "transparent",
                          boxShadow: on
                            ? "none"
                            : "inset 0 0 0 3px rgba(250,250,250,0.3)",
                        }}
                        aria-hidden="true"
                      />
                      <span
                        className={`t-label tnum ${on ? "text-voltage-yellow" : "text-paper/35"}`}
                      >
                        {p.step}
                      </span>
                      <span
                        className={`t-sub text-2xl transition-colors md:text-3xl ${
                          on ? "text-paper" : "text-paper/30"
                        }`}
                      >
                        {p.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="mt-10 hidden items-center gap-3 md:flex">
              <span className="rec-dot block h-2.5 w-2.5 bg-signal-red" />
              <span className="t-label text-paper/35 tnum">
                STEP {process[active].step} / {String(process.length).padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT — scrolling detail */}
        <div className="md:col-span-7 lg:col-span-8">
          {process.map((p, i) => (
            <div
              key={p.step}
              ref={(el) => {
                panels.current[i] = el;
              }}
              className="flex min-h-[70svh] flex-col justify-center border-b-[3px] border-paper/20 px-4 py-14 md:px-12 md:py-20"
            >
              <span
                className="t-display tnum block text-paper/10"
                style={{ fontSize: "clamp(4rem, 12vw, 11rem)" }}
                aria-hidden="true"
              >
                {p.step}
              </span>
              <h2 className="t-sub mt-2 text-4xl text-voltage-yellow md:text-6xl">{p.name}</h2>
              <p className="t-body mt-6 max-w-xl text-lg text-paper/75 md:text-xl">{p.line}</p>

              <ul className="mt-10 grid max-w-xl gap-px border-[3px] border-paper bg-paper sm:grid-cols-2">
                {p.detail.map((d) => (
                  <li key={d} className="t-label bg-void px-4 py-4 text-paper/70">
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
