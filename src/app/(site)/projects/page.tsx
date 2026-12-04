import type { Metadata } from "next";
import { ProjectsPage } from "@/components/os/site/projects-page";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Projects",
  description: "Selected works by Sandun Madhushan — full-stack web apps, tools, mobile and AI projects with case studies.",
  alternates: { canonical: "/projects" },
};

export default function Page() {
  return <ProjectsPage />;
}
