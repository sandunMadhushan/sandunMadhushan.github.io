import { DashboardView } from "@/components/os/admin/dashboard-view";
import { toProjectRow } from "@/components/os/admin/shared";
import { getMessages, getProjectsForAdmin, getSkills } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [projects, messages, skills] = await Promise.all([getProjectsForAdmin(), getMessages(), getSkills()]);

  return (
    <DashboardView
      projects={projects.map(toProjectRow)}
      messages={messages.slice(0, 3).map((m) => ({
        id: m.id,
        name: m.name,
        subject: m.subject,
        message: m.message,
        read: m.read,
        createdAt: m.createdAt.toISOString(),
      }))}
      messageTotal={messages.length}
      unread={messages.filter((m) => !m.read).length}
      skillCount={skills.length}
      skillGroups={new Set(skills.map((s) => s.category)).size}
    />
  );
}
