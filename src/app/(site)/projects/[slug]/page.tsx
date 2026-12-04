import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ProjectPreviewTopbar } from "@/components/admin/project-preview-topbar";
import { CaseStudy } from "@/components/os/site/case-study";
import { prisma } from "@/lib/prisma";
import { projectHeroSrc } from "@/lib/project-media";
import { getProjectBySlug, getProjects } from "@/lib/queries";

export const revalidate = 30;

type Params = { params: Promise<{ slug: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return { title: "Project not found", robots: { index: false } };
  const image = projectHeroSrc(project, "");
  return {
    title: project.title,
    description: project.description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: { title: project.title, description: project.description, images: image ? [{ url: image }] : undefined },
  };
}

export default async function ProjectDetailPage({ params, searchParams }: Params) {
  const { slug } = await params;
  const sp = (await searchParams) ?? {};
  const preview = sp.preview === "1";

  if (preview) {
    const session = await auth();
    if (!session?.user?.email) redirect(`/admin/login?callbackUrl=${encodeURIComponent(`/admin/projects`)}`);
  }

  const project = preview ? await prisma.project.findFirst({ where: { slug } }) : await getProjectBySlug(slug);
  if (!project) notFound();

  const all = preview ? [] : await getProjects();
  const idx = all.findIndex((p) => p.id === project.id);
  const prev = idx >= 0 && all.length > 1 ? all[(idx - 1 + all.length) % all.length] : null;
  const next = idx >= 0 && all.length > 1 ? all[(idx + 1) % all.length] : null;

  return (
    <>
      {preview ? (
        <ProjectPreviewTopbar projectId={project.id} projectTitle={project.title} published={project.published} topClassName="top-[32px]" />
      ) : null}
      <CaseStudy
        project={project}
        index={Math.max(0, idx)}
        total={all.length || 1}
        prev={prev ? { slug: prev.slug, title: prev.title } : null}
        next={next ? { slug: next.slug, title: next.title } : null}
        preview={preview}
      />
    </>
  );
}
