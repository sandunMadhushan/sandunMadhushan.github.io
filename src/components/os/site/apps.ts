import { Braces, FolderOpen, LayoutGrid, Mail, SquareTerminal, UserRound, type LucideIcon } from "lucide-react";

export type OsApp = {
  id: "home" | "about" | "projects" | "skills" | "terminal" | "contact";
  label: string;
  icon: LucideIcon;
  grad: string;
  /** Accent used for window highlights. */
  color: string;
  href: string;
};

export const OS_APPS: OsApp[] = [
  { id: "home", label: "Desktop", icon: LayoutGrid, grad: "linear-gradient(180deg,#7fdcff,#2a86dc)", color: "#5cc8ff", href: "/" },
  { id: "about", label: "About", icon: UserRound, grad: "linear-gradient(180deg,#aab0ff,#5059e0)", color: "#8b93ff", href: "/about" },
  { id: "projects", label: "Projects", icon: FolderOpen, grad: "linear-gradient(180deg,#ffd789,#e58a1f)", color: "#f0b44c", href: "/projects" },
  { id: "skills", label: "Skills", icon: Braces, grad: "linear-gradient(180deg,#7ef0c2,#0e9f6c)", color: "#3fcf9a", href: "/skills" },
  { id: "terminal", label: "Terminal", icon: SquareTerminal, grad: "linear-gradient(180deg,#45465a,#14151d)", color: "#2a2b3d", href: "/?open=terminal" },
  { id: "contact", label: "Contact", icon: Mail, grad: "linear-gradient(180deg,#ffab93,#e44a2f)", color: "#ff7a5c", href: "/contact" },
];

export const WALLPAPERS = [
  { id: "indigo", label: "Indigo Night", base: "#090a18", a: "#3036c9", b: "#7b4fe6", c: "#13a89b" },
  { id: "ember", label: "Ember", base: "#110907", a: "#b8400f", b: "#e8962a", c: "#6d1f3a" },
  { id: "glacier", label: "Glacier", base: "#06111a", a: "#0a86c2", b: "#27c1d9", c: "#4c55d8" },
] as const;

/** Per-category tint for project initials when there is no cover image. */
export const CATEGORY_TINT: Record<string, string> = {
  Web: "#8b93ff",
  FinTech: "#3fcf9a",
  AI: "#ff7a5c",
  Tools: "#f0b44c",
  Desktop: "#5cc8ff",
  Mobile: "#e48bff",
};

export const pad2 = (n: number) => String(n).padStart(2, "0");

export function initialsOf(title: string) {
  return title
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function tintOf(categories: string[]) {
  return CATEGORY_TINT[categories[0] ?? ""] ?? "#8b93ff";
}

/** Mono uppercase label style used across Sandun OS pages. */
export const EYEBROW: { fontFamily: string; fontSize: number; letterSpacing: string; textTransform: "uppercase" } = {
  fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
  fontSize: 11.5,
  letterSpacing: ".06em",
  textTransform: "uppercase",
};
