import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GithubImportPanel } from "@/components/admin/github-import-panel";
import { fetchGithubReposForAdmin } from "@/lib/github-import";

export const dynamic = "force-dynamic";

export default async function AdminGithubImportPage() {
  const result = await fetchGithubReposForAdmin();
  const initialRepos = result.ok ? result.repos : [];
  const initialError = result.ok ? null : result.message;

  return (
    <div className="os-legacy" style={{ padding: "clamp(14px,2vw,22px) clamp(14px,2.4vw,28px)" }}>
      <Link href="/admin/projects" className="os-btn-link" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
        <ArrowLeft size={13} aria-hidden />
        Back to projects
      </Link>
      <p style={{ margin: "0 0 20px", maxWidth: 680, fontSize: 13.5, lineHeight: 1.6, color: "var(--os-ink-3)" }}>
        Pull repositories into your portfolio as new projects. Each import fills in title, description, tech tags, GitHub URL, optional
        homepage, and README-based body text.
      </p>
      <GithubImportPanel initialRepos={initialRepos} initialError={initialError} />
    </div>
  );
}
