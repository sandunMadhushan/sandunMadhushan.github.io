import { AboutEditor } from "@/components/admin/about-editor";
import { AboutView } from "@/components/os/admin/about-view";
import { DEFAULT_ABOUT_HEADLINE, DEFAULT_ABOUT_INTRO, resolveHeroTagline } from "@/lib/about-content";
import { getAbout, getProjectsForAdmin } from "@/lib/queries";

export const dynamic = "force-dynamic";

function str(v: unknown, fallback: string) {
  return typeof v === "string" && v.trim() ? v : fallback;
}

export default async function AdminAboutPage() {
  const [about, adminProjects] = await Promise.all([getAbout(), getProjectsForAdmin()]);
  const stats = (about?.stats as Record<string, unknown> | null) ?? {};
  const intro = Array.isArray(stats.aboutIntro)
    ? (stats.aboutIntro as unknown[]).filter((p): p is string => typeof p === "string" && !!p.trim())
    : [];

  return (
    <AboutView
      stats={stats}
      initial={{
        headline: str(stats.aboutHeadline, DEFAULT_ABOUT_HEADLINE),
        tagline: resolveHeroTagline(stats.heroTagline),
        bio: (intro.length ? intro : [...DEFAULT_ABOUT_INTRO]).join("\n\n"),
        location: str(stats.location, "Matale, Sri Lanka"),
        role: str(stats.role, "Full-Stack Software Engineer"),
        openToWork: typeof stats.openToWork === "boolean" ? stats.openToWork : true,
      }}
      advanced={
        <AboutEditor
          about={about}
          adminProjects={adminProjects.map((p) => ({ id: p.id, title: p.title, published: p.published }))}
        />
      }
    />
  );
}
