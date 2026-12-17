import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent, getProjectDraft } from "@/lib/content";
import { isAdmin } from "@/lib/admin";
import { isPublished } from "@/lib/work";
import CaseStudy from "@/components/work/CaseStudy";

// Reads the admin session, so it is rendered per request and never cached.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

/**
 * PREVIEW — a project exactly as it will look once published, visible only
 * to someone signed in to the admin. Everyone else gets a 404, so an
 * unpublished sample cannot leak through a guessed address.
 */
export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAdmin())) notFound();

  const { slug } = await params;
  const project = await getProjectDraft(slug);
  if (!project) notFound();

  const others = (await getContent()).work.projects
    .filter((p) => isPublished(p) && p.slug !== project.slug)
    .slice(0, 3);

  return <CaseStudy project={project} others={others} preview={!isPublished(project)} />;
}
