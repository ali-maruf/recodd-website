import type { Metadata } from "next";
import { getContent } from "@/lib/content";
import { publishedProjects } from "@/lib/work";
import WorkGrid from "@/components/work/WorkGrid";
import WorkEmpty from "@/components/work/WorkEmpty";
import CtaBlock from "@/components/home/CtaBlock";
import Ticker from "@/components/Ticker";

export const metadata: Metadata = {
  title: "Work — Websites and Content",
  description:
    "Websites and content from REC ODD STUDIOS in Sydney. Studio samples and concept work are labelled as such.",
  alternates: { canonical: "/work" },
};

/**
 * WORK — a grid of every published project once there is something to show. Until the first
 * project is published the page shows a short, useful holding section
 * instead of an empty grid.
 */
export default async function WorkPage() {
  const content = await getContent();
  const hasWork = publishedProjects(content).length > 0;

  return (
    <div className="pt-[4.5rem] md:pt-[5.6rem]">
      {hasWork ? (
        <>
          <WorkGrid />
          <Ticker bg="var(--color-voltage-yellow)" fg="var(--color-void)" />
        </>
      ) : (
        <>
          <WorkEmpty />
          <Ticker bg="var(--color-voltage-yellow)" fg="var(--color-void)" />
          <CtaBlock section="02" />
        </>
      )}
    </div>
  );
}
