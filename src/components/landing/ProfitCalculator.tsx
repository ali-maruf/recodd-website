"use client";

import { useId, useState } from "react";

type Copy = {
  spendLabel: string;
  spendDefault: number;
  customersLabel: string;
  customersDefault: number;
  resultLabel: string;
  paybackLabel: string;
  note: string;
};

const aud = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;

/**
 * Two sliders and a number. Big type, no jargon: the point is for an owner
 * to see their own business in the maths, not ours. Server-rendered with
 * the defaults, so the result is readable before any script runs.
 */
export default function ProfitCalculator({ copy, buildPrice, buildName }: { copy: Copy; buildPrice: number; buildName: string }) {
  const [spend, setSpend] = useState(clamp(copy.spendDefault, 10, 1000));
  const [customers, setCustomers] = useState(clamp(copy.customersDefault, 1, 30));
  const spendId = useId();
  const customersId = useId();

  const yearly = spend * customers * 52;
  const weekly = spend * customers;
  const paybackWeeks = weekly > 0 ? Math.ceil(buildPrice / weekly) : 0;
  const payback =
    paybackWeeks <= 1 ? "about a week" : paybackWeeks < 9 ? `${paybackWeeks} weeks` : `${Math.ceil(paybackWeeks / 4.33)} months`;

  return (
    <div className="grid gap-8 border-[3px] border-voltage-yellow bg-void p-6 md:grid-cols-2 md:gap-12 md:p-10">
      <div className="flex flex-col gap-10">
        <Slider
          id={spendId}
          label={copy.spendLabel}
          value={spend}
          display={aud(spend)}
          min={10}
          max={1000}
          step={10}
          onChange={setSpend}
        />
        <Slider
          id={customersId}
          label={copy.customersLabel}
          value={customers}
          display={String(customers)}
          min={1}
          max={30}
          step={1}
          onChange={setCustomers}
        />
      </div>

      <div className="flex flex-col justify-center border-t-[3px] border-paper/20 pt-8 md:border-l-[3px] md:border-t-0 md:pl-12 md:pt-0" aria-live="polite">
        <p className="text-lg text-paper/70">{copy.resultLabel}</p>
        <p className="t-sub tnum mt-2 text-voltage-yellow" style={{ fontSize: "clamp(2.8rem, 8vw, 5rem)", lineHeight: 1 }}>
          {aud(yearly)}
        </p>
        <p className="mt-6 text-lg text-paper/70">
          A {buildName.toLowerCase()} {copy.paybackLabel}
        </p>
        <p className="mt-1 text-3xl font-semibold text-paper md:text-4xl">{payback}</p>
        <p className="mt-2 text-base text-paper/45">at {aud(buildPrice)}</p>
      </div>

      <p className="text-base leading-relaxed text-paper/50 md:col-span-2">{copy.note}</p>
    </div>
  );
}

function clamp(n: number, lo: number, hi: number) {
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
}

function Slider({
  id,
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-lg text-paper/80 md:text-xl">
          {label}
        </label>
        <span className="t-sub tnum shrink-0 text-3xl text-paper">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="calc-range mt-4 w-full"
      />
    </div>
  );
}
