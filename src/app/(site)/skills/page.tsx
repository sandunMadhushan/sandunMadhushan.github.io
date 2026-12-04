import type { Metadata } from "next";
import { SkillsPage } from "@/components/os/site/skills-page";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Skills",
  description: "The languages, frameworks, databases and platforms Sandun Madhushan builds with — frontend to deployment.",
  alternates: { canonical: "/skills" },
};

export default function Page() {
  return <SkillsPage />;
}
