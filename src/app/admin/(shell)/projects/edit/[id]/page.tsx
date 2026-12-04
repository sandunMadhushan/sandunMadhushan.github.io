import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/admin/project-form";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) notFound();

  return (
    <div className="os-legacy">
      <ProjectForm project={project} />
    </div>
  );
}
