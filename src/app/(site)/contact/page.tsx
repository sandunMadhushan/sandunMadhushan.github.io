import type { Metadata } from "next";
import { ContactPage } from "@/components/os/site/contact-page";

export const metadata: Metadata = {
  title: "Contact",
  description: "Internships, collaborations or a technical question — send Sandun Madhushan a message.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return <ContactPage />;
}
