import type { Metadata } from "next";
import { AboutPage } from "@/components/os/site/about-page";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "About",
  description:
    "Sandun Madhushan — aspiring software engineer from Matale, Sri Lanka, building reliable full-stack web apps with React, TypeScript and Node.js.",
  alternates: { canonical: "/about" },
};

export default function Page() {
  return <AboutPage />;
}
