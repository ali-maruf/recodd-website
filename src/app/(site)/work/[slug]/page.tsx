import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent, getProject, getProjectSlugs } from "@/lib/content";
import { isPublished, projectLabel } from "@/lib/work";
import CaseStudy from "@/components/work/CaseStudy";

export async function generateStaticParams() {
  return (await getProjectSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return { title: "Project not found" };
  const label = projectLabel(project);
  const cover = project.reels[0]?.poster || project.cover;

  return {
    title: `${[project.client, project.suburb.trim()].filter(Boolean).join(", ")} — ${project.headline}`,
    description: `${label ? `${label[0]}${label.slice(1).toLowerCase()}. ` : ""}${project.brief}`,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: {
      title: `${project.client} — ${project.headline}`,
      description: project.brief,
      images: cover ? [cover] : undefined,
    },
  };
}

/** Published projects only. An unpublished slug is a 404 to the public. */
export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const others = (await getContent()).work.projects
    .filter((p) => isPublished(p) && p.slug !== project.slug)
    .slice(0, 3);

  return <CaseStudy project={project} others={others} />;
}
