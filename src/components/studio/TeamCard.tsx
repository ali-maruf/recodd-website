"use client";

import Image from "next/image";
import { useState } from "react";
import type { TeamMember } from "@/lib/content-types";
import PixelReveal from "@/components/PixelReveal";

/**
 * Duotone red/black portrait that resolves to full colour on hover.
 * The duotone is a blend stack, not a filter, so it stays on-brand red
 * rather than drifting to whatever hue-rotate lands on.
 */
export default function TeamCard({ member, index }: { member: TeamMember; index: number }) {
  // No photo set yet counts as broken: show the numbered slate.
  const [broken, setBroken] = useState(!member.photo);

  return (
    <article className="group border-[3px] border-paper bg-void">
      <PixelReveal cols={8} rows={10}>
        <div className="relative overflow-hidden bg-carbon" style={{ aspectRatio: "4 / 5" }}>
          {!broken ? (
            <>
              <Image
                src={member.photo}
                alt={`${member.name}, ${member.role} at REC ODD STUDIOS`}
                onError={() => setBroken(true)}
                fill
                sizes="(max-width: 640px) 90vw, (max-width: 1280px) 45vw, 22rem"
                className="object-cover grayscale contrast-125 transition-[filter] duration-300 group-hover:grayscale-0 group-hover:contrast-100"
              />
              {/* Red duotone wash, lifted on hover. */}
              <span
                className="pointer-events-none absolute inset-0 bg-signal-red opacity-55 mix-blend-color transition-opacity duration-300 group-hover:opacity-0"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute inset-0 bg-void opacity-30 mix-blend-multiply transition-opacity duration-300 group-hover:opacity-0"
                aria-hidden="true"
              />
            </>
          ) : (
            // No portrait yet: a plain slate with their initials. Nothing
            // here addresses whoever runs the site.
            <div className="sc-hatch flex h-full w-full items-center justify-center" aria-hidden="true">
              <span className="t-display bg-void px-4 py-2 text-paper" style={{ fontSize: "3rem" }}>
                {member.name
                  .split(/\s+/)
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)}
              </span>
            </div>
          )}

          <span className="t-label absolute left-3 top-3 bg-void/85 px-2 py-1 text-voltage-yellow tnum">
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>
      </PixelReveal>

      <div className="border-t-[3px] border-paper p-5">
        <h3 className="t-sub text-xl text-paper">{member.name}</h3>
        <p className="t-label mt-2 text-voltage-yellow">{member.role}</p>
        <p className="t-body mt-3 text-sm text-paper/50">{member.line}</p>
      </div>
    </article>
  );
}
