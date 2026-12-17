"use client";

import { useEffect } from "react";
import MagneticButton from "@/components/MagneticButton";
import RegistrationMarks from "@/components/RegistrationMarks";

/** Branded recovery screen for an unexpected error on a public page. */
export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[REC ODD] Page error:", error);
  }, [error]);

  return (
    <section className="relative flex min-h-[100svh] flex-col items-center justify-center bg-void px-4 text-center">
      <RegistrationMarks colour="var(--color-signal-red)" />
      <p className="t-label mb-6 flex items-center gap-3 text-signal-red">
        <span className="rec-dot block h-2.5 w-2.5 bg-signal-red" />
        SIGNAL DROPPED
      </p>
      <h1 className="t-display text-paper" style={{ fontSize: "clamp(2.5rem, 12vw, 9rem)" }}>
        BAD TAKE
      </h1>
      <p className="t-body mt-4 max-w-sm text-paper/55">
        Something broke on our end. Try again. If it keeps happening, tell us through the contact page and we&rsquo;ll sort it.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <MagneticButton onClick={reset} variant="red">
          TRY AGAIN
        </MagneticButton>
        <MagneticButton href="/" variant="outline">
          BACK TO START
        </MagneticButton>
      </div>
      {error.digest && <p className="t-label mt-8 text-paper/25">REF {error.digest}</p>}
    </section>
  );
}
