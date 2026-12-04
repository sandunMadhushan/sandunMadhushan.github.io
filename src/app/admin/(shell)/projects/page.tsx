import { ProjectsView } from "@/components/os/admin/projects-view";
import { toProjectRow } from "@/components/os/admin/shared";
import { getProjectsForAdmin } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const projects = await getProjectsForAdmin();
  return <ProjectsView projects={projects.map(toProjectRow)} />;
}
