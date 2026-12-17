import Link from "next/link";
import MagneticButton from "@/components/MagneticButton";
import type { Metadata } from "next";
import RegistrationMarks from "@/components/RegistrationMarks";

export const metadata: Metadata = { title: "Page not found — REC ODD STUDIOS" };

export default function NotFound() {
  return (
    <section className="relative flex min-h-[100svh] flex-col items-center justify-center bg-void px-4 text-center">
      <RegistrationMarks colour="var(--color-signal-red)" />
      <p className="t-label mb-6 flex items-center gap-3 text-signal-red">
        <span className="rec-dot block h-2.5 w-2.5 bg-signal-red" />
        NO SIGNAL
      </p>
      <h1 className="t-display text-paper" style={{ fontSize: "clamp(4rem, 16vw, 11rem)" }}>
        404
      </h1>
      <p className="t-body mt-4 max-w-sm text-paper/70">
        That page does not exist. It may have moved, or the link was mistyped.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <MagneticButton href="/" variant="red">
          BACK TO START
        </MagneticButton>
        <MagneticButton href="/websites" variant="outline">
          SEE WEBSITE OPTIONS
        </MagneticButton>
      </div>
      <Link href="/contact" className="t-label mt-10 text-paper/60 hover:text-voltage-yellow">
        OR GET IN TOUCH
      </Link>
    </section>
  );
}
