"use client";

import { useEffect, useRef, useState } from "react";
import { useContent } from "@/components/ContentProvider";
import { formatStat } from "@/lib/format";
import { useReducedMotion } from "@/lib/useReducedMotion";

function Counter({
  value,
  suffix,
  label,
  format,
}: {
  value: number;
  suffix: string;
  label: string;
  format: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (reduced) {
      setN(value);
      return;
    }

    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.disconnect();
          const start = performance.now();
          const DURATION = 1500;
          const tick = (now: number) => {
            const p = Math.min((now - start) / DURATION, 1);
            // Steps, not a smooth ramp — it should feel like a counter.
            const eased = 1 - Math.pow(1 - p, 3);
            setN(eased * value);
            if (p < 1) raf = requestAnimationFrame(tick);
            else setN(value);
          };
          raf = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 }
    );

    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, reduced]);

  return (
    <div ref={ref} className="flex flex-col justify-between bg-void p-7 md:p-9">
      <span
        className="t-display tnum block text-voltage-yellow"
        style={{ fontSize: "clamp(2.8rem, 7vw, 6rem)" }}
      >
        {formatStat(n, format)}
        {suffix}
      </span>
      <span className="t-label mt-6 text-paper/50">{label}</span>
    </div>
  );
}

export default function NumbersSection() {
  const content = useContent();
  const { numbers } = content.home;
  // A statistic with no label is an empty slot, not a number to show.
  const stats = numbers.stats.filter((s) => s.label.trim());
  if (stats.length === 0) return null;

  return (
    <section
      className="section-y bg-void"
      data-section="08"
      data-section-label="NUMBERS"
      aria-labelledby="numbers-title"
    >
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="t-label mb-4 text-signal-red">{numbers.eyebrow}</p>
            <h2
              id="numbers-title"
              className="t-display t-d2 text-paper"
            >
              {numbers.title}
            </h2>
          </div>
          {numbers.note && <p className="t-label max-w-xs text-signal-red/80">{numbers.note}</p>}
        </div>

        <div className="mt-14 grid gap-px border-[3px] border-paper bg-paper sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((s) => (
            <Counter key={s.label} {...s} />
          ))}
        </div>
      </div>
    </section>
  );
}
