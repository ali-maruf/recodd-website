"use client";

import { useState } from "react";
import { useContent } from "@/components/ContentProvider";

/** Accordion with pixel +/– markers. One open at a time. */
export default function Faq() {
  const content = useContent();
  const { faq } = content.services;
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section
      className="bg-void px-4 py-20 md:px-6 md:py-28"
      data-section="05"
      data-section-label="FAQ"
      aria-labelledby="faq-title"
    >
      <div className="mx-auto max-w-[1100px]">
        <h2
          id="faq-title"
          className="t-display text-paper"
          style={{ fontSize: "clamp(2.4rem, 7vw, 6rem)" }}
        >
          QUESTIONS
        </h2>

        <div className="mt-12 border-t-[3px] border-paper">
          {faq.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="border-b-[3px] border-paper">
                <h3>
                  <button
                    type="button"
                    data-cursor="link"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${i}`}
                    id={`faq-btn-${i}`}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left transition-colors hover:text-voltage-yellow"
                  >
                    <span className="t-sub text-xl text-paper transition-colors group-hover:text-voltage-yellow md:text-2xl">
                      {item.q}
                    </span>

                    {/* Pixel +/– marker, drawn from two blocks. */}
                    <span
                      className="relative block h-5 w-5 shrink-0"
                      aria-hidden="true"
                    >
                      <span className="absolute left-0 top-1/2 block h-[3px] w-5 -translate-y-1/2 bg-voltage-yellow" />
                      <span
                        className="absolute left-1/2 top-0 block h-5 w-[3px] -translate-x-1/2 bg-voltage-yellow transition-transform duration-150"
                        style={{ transform: isOpen ? "translateX(-50%) scaleY(0)" : "translateX(-50%) scaleY(1)" }}
                      />
                    </span>
                  </button>
                </h3>

                <div
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-btn-${i}`}
                  hidden={!isOpen}
                  className="pb-7"
                >
                  <p className="t-body max-w-2xl text-lg text-paper/65">{item.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
