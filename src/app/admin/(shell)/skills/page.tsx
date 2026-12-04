import { SkillsView } from "@/components/os/admin/skills-view";
import { getSkills } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminSkillsPage() {
  const skills = await getSkills();
  return (
    <SkillsView
      skills={skills.map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category,
        description: s.description,
        proficiency: s.proficiency,
        icon: s.icon,
      }))}
    />
  );
}
