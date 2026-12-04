/**
 * Server-side loader for "Sandun OS" — the desktop-style public site.
 * Everything here is plain JSON so it can cross into client components.
 */
import type { Project, Skill, SocialLink } from "@prisma/client";
import {
  DEFAULT_ABOUT_HEADLINE,
  DEFAULT_ABOUT_INTRO,
  resolveHeroTagline,
  resolveHomeAboutBody,
  stripColomboFromCopy,
} from "@/lib/about-content";
import { resolveHomeShowcaseProjects } from "@/lib/home-showcase";
import { resolveDisplayImageSrc } from "@/lib/image-url";
import { parseProjectCategories } from "@/lib/project-categories";
import { projectCardSrc } from "@/lib/project-media";
import { resolvePortraitSrc } from "@/lib/site-constants";
import { resolveSkillIconKey } from "@/components/skill-tech-icon";
import { resolveSkillDescription, sortSkillsLikeWebsite } from "@/lib/skill-auto";
import { labelForSocialPlatform } from "@/lib/social-platforms";
import { getAbout, getProjects, getSkills, getSocialLinks } from "@/lib/queries";

export const OS_EMAIL = "hello@madhushan.me";
export const OS_PHONE = "+94 71 134 9060";
export const OS_PHONE_HREF = "+94711349060";

export type OsProject = {
  id: string;
  slug: string;
  title: string;
  description: string;
  categories: string[];
  tech: string[];
  featured: boolean;
  cover: string | null;
  liveLink: string | null;
  githubLink: string | null;
};

export type OsSkillItem = { name: string; icon: string; d: string };
export type OsSkillLayer = { id: string; eyebrow: string; title: string; items: OsSkillItem[] };

export type OsStat = { n: number; suffix: string; label: string; raw: string };
export type OsTimelineItem = { period: string; title: string; body: string };

export type OsProfile = {
  name: string;
  role: string;
  location: string;
  email: string;
  phone: string;
  phoneHref: string;
  tagline: string;
  headline: string;
  homeAbout: string;
  intro: string[];
  specialization: string;
  quote: string;
  openToWork: boolean;
  portrait: string;
};

export type OsSocial = { platform: string; label: string; url: string; /** GitHub username when this link is the GitHub profile. */ ghUser?: string };

export type OsData = {
  profile: OsProfile;
  stats: OsStat[];
  timeline: OsTimelineItem[];
  principles: { t: string; d: string }[];
  projects: OsProject[];
  /** Project shown in the desktop "Featured" widget. */
  featuredSlug: string | null;
  filters: string[];
  skills: OsSkillLayer[];
  skillCount: number;
  socials: OsSocial[];
};

const SKILL_LAYERS: { id: string; eyebrow: string; title: string; categories: string[] }[] = [
  { id: "frontend", eyebrow: "Presentation Layer", title: "Frontend & Languages", categories: ["Frontend", "Languages"] },
  { id: "backend", eyebrow: "Logic", title: "Backend Core", categories: ["Backend"] },
  { id: "mobile", eyebrow: "Native & Mobile", title: "Platforms & devices", categories: ["Mobile"] },
  { id: "data", eyebrow: "Persistence", title: "Database systems", categories: ["Database"] },
  { id: "workflow", eyebrow: "Infrastructure & Workflow", title: "The digital workbench", categories: ["Tools"] },
  { id: "cloud", eyebrow: "Hosting & Cloud Delivery", title: "Deployment platforms", categories: ["Deployment"] },
];

const FILTER_ORDER = ["Web", "FinTech", "AI", "Tools", "Desktop", "Mobile"];

const DEFAULT_PRINCIPLES = [
  { t: "Performance-aware builds", d: "Faster loads and clearer UX—without sacrificing readability." },
  { t: "Maintainable structure", d: "Code organized so teammates (and future me) can follow along." },
  { t: "Design-to-implementation", d: "Turning layouts and specs into polished, responsive interfaces." },
];

const DEFAULT_TIMELINE: OsTimelineItem[] = [
  {
    period: "2020 — 2024",
    title: "Foundations",
    body: "Early focus on programming fundamentals, data structures, and the habits that still guide how I structure code today.",
  },
  {
    period: "2024 — 2026",
    title: "Deeper into full-stack",
    body: "Coursework and projects that pushed into APIs, databases, and shipping usable UIs—not just tutorials, but end-to-end builds.",
  },
  {
    period: "Present Day",
    title: "Software Engineering track",
    body: "Formal SE studies plus personal projects—performance, accessibility, and clearer architecture with every commit.",
  },
];

function str(v: unknown, fallback: string) {
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
}

/** "6+" → { n: 6, suffix: "+" }; "2+ years" → { n: 2, suffix: "+" }. */
function parseStat(value: string, label: string): OsStat {
  const m = value.match(/^\s*(\d+)\s*([^\d\s]*)/);
  return m ? { n: Number(m[1]), suffix: m[2] ?? "", label, raw: value } : { n: 0, suffix: "", label, raw: value };
}

export function toOsProject(p: Project): OsProject {
  const cover = projectCardSrc(p, "");
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description,
    categories: parseProjectCategories(p.category),
    tech: p.technologies,
    featured: p.featured,
    cover: cover || null,
    liveLink: p.liveLink,
    githubLink: p.githubLink,
  };
}

function skillLayers(skills: Skill[]): OsSkillLayer[] {
  const sorted = sortSkillsLikeWebsite(skills);
  return SKILL_LAYERS.map((l) => ({
    id: l.id,
    eyebrow: l.eyebrow,
    title: l.title,
    items: sorted
      .filter((s) => l.categories.includes(s.category))
      .map((s) => ({
        name: s.name,
        icon: resolveSkillIconKey(s.icon, s.name),
        d: resolveSkillDescription(s.description, s.name, s.icon),
      })),
  })).filter((l) => l.items.length > 0);
}

function socials(rows: SocialLink[]): OsSocial[] {
  return rows.map((r) => {
    let ghUser: string | undefined;
    if (r.platform === "github") {
      try {
        const u = new URL(r.url);
        // Short redirect links (madhushan.me/github) don't contain the username.
        ghUser = /(^|\.)github\.com$/.test(u.hostname) ? u.pathname.split("/").filter(Boolean)[0] : undefined;
      } catch {
        /* ignore */
      }
      ghUser ||= process.env.GITHUB_USERNAME?.trim() || "sandunMadhushan";
    }
    return { platform: r.platform, label: labelForSocialPlatform(r.platform), url: r.url, ghUser };
  });
}

export async function getOsData(): Promise<OsData> {
  const [about, projects, skills, links] = await Promise.all([getAbout(), getProjects(), getSkills(), getSocialLinks()]);
  const stats = (about?.stats as Record<string, unknown> | null) ?? {};

  const introRaw = Array.isArray(stats.aboutIntro) ? (stats.aboutIntro as unknown[]) : [];
  const intro = introRaw
    .filter((p): p is string => typeof p === "string" && !!p.trim())
    .map(stripColomboFromCopy);

  const statCards = Array.isArray(stats.statCards) ? (stats.statCards as { value?: unknown; label?: unknown }[]) : [];
  const parsedStats = statCards
    .filter((c) => typeof c?.value === "string" && typeof c?.label === "string")
    .map((c) => parseStat(c.value as string, c.label as string));

  const timelineRaw = Array.isArray(stats.timeline) ? (stats.timeline as Record<string, unknown>[]) : [];
  const timeline = timelineRaw
    .filter((t) => typeof t?.title === "string")
    .map((t) => ({ period: str(t.period, ""), title: str(t.title, ""), body: str(t.body, "") }));

  const osProjects = projects.map(toOsProject);
  const showcase = resolveHomeShowcaseProjects(projects, stats);
  const featured = showcase[0] ?? projects.find((p) => p.featured) ?? projects[0] ?? null;

  const usedCats = new Set(osProjects.flatMap((p) => p.categories));
  const filters = [
    "All",
    ...FILTER_ORDER.filter((c) => usedCats.has(c)),
    ...Array.from(usedCats).filter((c) => !FILTER_ORDER.includes(c)).sort(),
  ];

  const layers = skillLayers(skills);

  return {
    profile: {
      name: "Sandun Madhushan",
      role: str(stats.role, "Full-Stack Software Engineer"),
      location: str(stats.location, "Matale, Sri Lanka"),
      email: OS_EMAIL,
      phone: OS_PHONE,
      phoneHref: OS_PHONE_HREF,
      tagline: resolveHeroTagline(stats.heroTagline),
      headline: str(stats.aboutHeadline, DEFAULT_ABOUT_HEADLINE),
      homeAbout: resolveHomeAboutBody(stats.homeAboutBody),
      intro: intro.length ? intro : [...DEFAULT_ABOUT_INTRO],
      specialization: str(stats.ctaSpecialization, "Full-stack web apps, TypeScript/React, and APIs—always learning deeper."),
      quote: str(
        stats.contactQuote,
        "I'm always up for a thoughtful technical conversation—whether it's an internship, a team project, or feedback on something I've shipped.",
      ),
      openToWork: typeof stats.openToWork === "boolean" ? stats.openToWork : true,
      portrait: resolveDisplayImageSrc(resolvePortraitSrc(stats.aboutPortrait as string | undefined)),
    },
    stats: parsedStats.length
      ? parsedStats
      : [
          { n: 6, suffix: "+", label: "Projects & builds", raw: "6+" },
          { n: 10, suffix: "+", label: "Technologies", raw: "10+" },
          { n: 2, suffix: "+", label: "Years learning & shipping", raw: "2+" },
        ],
    timeline: timeline.length ? timeline : DEFAULT_TIMELINE,
    principles: DEFAULT_PRINCIPLES,
    projects: osProjects,
    featuredSlug: featured?.slug ?? null,
    filters,
    skills: layers,
    skillCount: layers.reduce((a, l) => a + l.items.length, 0),
    socials: socials(links),
  };
}
