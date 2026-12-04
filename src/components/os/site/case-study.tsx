import Link from "next/link";
import type { Project } from "@prisma/client";
import { ArtifactGallery } from "@/components/projects/artifact-gallery";
import { MarkdownContent } from "@/components/markdown-content";
import { parseProjectCategories } from "@/lib/project-categories";
import { projectGallerySrcs, projectHeroSrc } from "@/lib/project-media";
import { EYEBROW, pad2 } from "./apps";
import { CaseHero } from "./case-hero";
import { PageFrame } from "./page-frame";

type Challenge = { title: string; description: string };
type Result = { label: string; value: string };

const AMBER = "#f0b44c";

function SectionHead({ index, label, count }: { index: string; label: string; count?: number }) {
  return (
    <div data-reveal="" style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, paddingBottom: 14, borderBottom: "1px solid rgba(255,255,255,.07)" }}>
      <span style={{ ...EYEBROW, color: AMBER }}>
        <span style={{ color: "#a9a8bd" }}>{index}</span> {label}
      </span>
      {count !== undefined ? (
        <span className="os-mono" style={{ fontSize: 11.5, color: "#8d8ca3" }}>
          {pad2(count)}
        </span>
      ) : null}
    </div>
  );
}

export function CaseStudy({
  project,
  index,
  total,
  prev,
  next,
  preview,
}: {
  project: Project;
  index: number;
  total: number;
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
  preview?: boolean;
}) {
  const categories = parseProjectCategories(project.category);
  const hero = projectHeroSrc(project, "");
  const gallery = projectGallerySrcs(project);
  const challenges = (Array.isArray(project.challenges) ? (project.challenges as Challenge[]) : []).filter((c) => c?.title);
  const resolutionsRaw = Array.isArray((project as unknown as { resolutions?: unknown }).resolutions)
    ? ((project as unknown as { resolutions: Challenge[] }).resolutions ?? []).filter((r) => r?.title)
    : [];
  const resolutions = resolutionsRaw.length
    ? resolutionsRaw
    : project.features.slice(0, challenges.length).map((f) => ({ title: "Feature focus", description: f }));
  const results = (Array.isArray(project.results) ? (project.results as Result[]) : []).filter((r) => r?.label);
  const links = [
    project.liveLink ? { href: project.liveLink, label: "Live demo ↗", primary: true } : null,
    project.githubLink ? { href: project.githubLink, label: "Source on GitHub ↗" } : null,
    project.blogLink ? { href: project.blogLink, label: "Read the write-up ↗" } : null,
  ].filter(Boolean) as { href: string; label: string; primary?: boolean }[];

  return (
    <PageFrame
      label={`${project.title} case study`}
      title={`~/projects/${project.slug}`}
      mono
      maxWidth={1220}
      windowHref={`/?open=project:${project.slug}`}
      aside={{ href: "/projects", label: "← All projects" }}
    >
      <section style={{ padding: "clamp(28px,5vw,64px)", display: "flex", flexDirection: "column", gap: 24 }}>
        <div data-in="" style={{ ...EYEBROW, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <span style={{ color: "#a9a8bd" }}>{preview ? "Preview" : `${pad2(index + 1)} / ${pad2(total)}`}</span>
          <span style={{ color: AMBER }}>{categories.join(" · ")}</span>
          {project.featured ? <span style={{ padding: "4px 10px", borderRadius: 999, background: AMBER, color: "#231703" }}>Featured</span> : null}
        </div>
        <h1 data-in="" style={{ margin: 0, maxWidth: 1000, fontSize: "clamp(40px,6vw,92px)", fontWeight: 600, lineHeight: 0.95, letterSpacing: "-0.05em", textWrap: "balance" }}>
          {project.title}
        </h1>
        <p data-in="" style={{ margin: 0, maxWidth: 720, fontSize: "clamp(17px,1.4vw,20px)", lineHeight: 1.6, color: "#cfcee0", textWrap: "pretty" }}>
          {project.description}
        </p>
        <div data-in="" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener" className={l.primary ? "ocs-btn ocs-btn-amber" : "ocs-btn"}>
              {l.label}
            </a>
          ))}
          <Link href="/contact" className="ocs-btn">
            Ask me about it
          </Link>
        </div>
      </section>

      <CaseHero src={hero || null} title={project.title} categories={categories} />

      <section
        style={{
          padding: "clamp(40px,6vw,80px) clamp(28px,5vw,64px)",
          display: "grid",
          gridTemplateColumns: "minmax(0,1fr)",
          gap: "clamp(28px,4vw,56px)",
        }}
        className="ocs-overview"
      >
        <aside data-reveal="" style={{ display: "flex", flexDirection: "column", gap: 14 }} className="ocs-meta">
          <span style={{ ...EYEBROW, color: AMBER }}>Stack</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {project.technologies.map((t) => (
              <span key={t} data-chip="" className="os-mono" style={{ padding: "9px 14px", borderRadius: 10, background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.08)", fontSize: 12.5 }}>
                {t}
              </span>
            ))}
          </div>
          <span style={{ ...EYEBROW, color: AMBER, marginTop: 14 }}>Categories</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {categories.map((c) => (
              <span key={c} style={{ padding: "9px 14px", borderRadius: 10, background: "rgba(240,180,76,.12)", color: "#f7cf86", fontSize: 13 }}>
                {c}
              </span>
            ))}
          </div>
          {project.features.length ? (
            <>
              <span style={{ ...EYEBROW, color: AMBER, marginTop: 14 }}>Deliverables</span>
              <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
                {project.features.map((f) => (
                  <li key={f} style={{ display: "flex", gap: 10, fontSize: 14, lineHeight: 1.55, color: "#cfcee0" }}>
                    <span aria-hidden style={{ width: 6, height: 6, marginTop: 8, borderRadius: 2, background: AMBER, flexShrink: 0 }} />
                    {f}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </aside>
        <div data-reveal="" style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
          <span style={{ ...EYEBROW, color: AMBER }}>Overview</span>
          <div className="ocs-md">
            <MarkdownContent content={project.content} />
          </div>
        </div>
      </section>

      {gallery.length ? (
        <section style={{ padding: "0 clamp(16px,3vw,40px) clamp(40px,6vw,72px)" }} className="ocs-gallery">
          <SectionHead index="02" label="Artifacts" count={gallery.length} />
          <ArtifactGallery srcs={gallery} title={project.title} />
        </section>
      ) : null}

      {challenges.length || resolutions.length ? (
        <section style={{ padding: "0 clamp(16px,3vw,40px) clamp(40px,6vw,72px)", display: "flex", flexDirection: "column", gap: 14 }}>
          <SectionHead index="03" label="Problems & resolutions" />
          {challenges.map((c, i) => {
            const r = resolutions[i];
            return (
              <div key={i} data-reveal="" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 12 }}>
                <div style={{ padding: 22, borderRadius: 16, background: "rgba(255,122,92,.07)", border: "1px solid rgba(255,122,92,.18)", display: "flex", flexDirection: "column", gap: 8 }}>
                  <span style={{ ...EYEBROW, fontSize: 11, color: "#ff9a80" }}>
                    {pad2(i + 1)} — Friction
                  </span>
                  <h3 style={{ margin: 0, fontSize: 19, fontWeight: 600, letterSpacing: "-0.02em" }}>{c.title}</h3>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: "#cfcee0" }}>{c.description}</p>
                </div>
                {r ? (
                  <div style={{ padding: 22, borderRadius: 16, background: "rgba(61,220,132,.06)", border: "1px solid rgba(61,220,132,.18)", display: "flex", flexDirection: "column", gap: 8 }}>
                    <span style={{ ...EYEBROW, fontSize: 11, color: "#7ff0b0" }}>Resolution</span>
                    <h3 style={{ margin: 0, fontSize: 19, fontWeight: 600, letterSpacing: "-0.02em" }}>{r.title}</h3>
                    <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: "#cfcee0" }}>{r.description}</p>
                  </div>
                ) : null}
              </div>
            );
          })}
          {resolutions.slice(challenges.length).map((r, i) => (
            <div key={`r${i}`} data-reveal="" style={{ padding: 22, borderRadius: 16, background: "rgba(61,220,132,.06)", border: "1px solid rgba(61,220,132,.18)", display: "flex", flexDirection: "column", gap: 8 }}>
              <span style={{ ...EYEBROW, fontSize: 11, color: "#7ff0b0" }}>Resolution</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>{r.title}</h3>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: "#cfcee0" }}>{r.description}</p>
            </div>
          ))}
        </section>
      ) : null}

      {results.length ? (
        <section style={{ padding: "0 clamp(16px,3vw,40px) clamp(40px,6vw,72px)", display: "flex", flexDirection: "column", gap: 14 }}>
          <SectionHead index="04" label="Outcomes" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 12 }}>
            {results.map((r) => (
              <div key={r.label} data-reveal="" style={{ padding: 22, borderRadius: 16, background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.08)", display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: "clamp(36px,4vw,56px)", fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 1, color: AMBER }}>{r.value}</span>
                <span style={{ ...EYEBROW, fontSize: 11, color: "#a9a8bd" }}>{r.label}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {prev || next ? (
        <nav aria-label="More projects" style={{ padding: "0 clamp(16px,3vw,40px) clamp(16px,3vw,40px)", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 14 }}>
          {prev ? (
            <Link data-reveal="" href={`/projects/${prev.slug}`} className="ocs-pn">
              <span style={{ ...EYEBROW, fontSize: 11, color: "#a9a8bd" }}>← Previous</span>
              <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em" }}>{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link data-reveal="" href={`/projects/${next.slug}`} className="ocs-pn" style={{ textAlign: "right" }}>
              <span style={{ ...EYEBROW, fontSize: 11, color: "#a9a8bd" }}>Next →</span>
              <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em" }}>{next.title}</span>
            </Link>
          ) : null}
        </nav>
      ) : null}

      <style>{`
        .ocs-btn{padding:13px 20px;border-radius:11px;background:rgba(255,255,255,.08);color:#ecebf3;font-size:14px;font-weight:500;transition:filter .15s,background-color .15s}
        .ocs-btn:hover{background:rgba(255,255,255,.14);color:#fff}
        .ocs-btn-amber{background:#f0b44c;color:#231703;font-weight:600}
        .ocs-btn-amber:hover{background:#f7c66b;color:#231703}
        .ocs-pn{padding:22px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:8px;color:#ecebf3;transition:border-color .3s}
        .ocs-pn:hover{border-color:rgba(240,180,76,.45);color:#ecebf3}
        @media (min-width:960px){.ocs-overview{grid-template-columns:minmax(0,300px) minmax(0,1fr) !important}.ocs-meta{position:sticky;top:96px;align-self:start}}
        .ocs-md .markdown-content{color:#cfcee0;font-size:16px}
        .ocs-md video,.ocs-md iframe{max-width:100%;height:auto;border-radius:14px;border:1px solid rgba(255,255,255,.1);background:#000;display:block}
        .ocs-md img{border-radius:10px}
        .ocs-md pre{border-radius:12px !important}
        .ocs-gallery .mt-10{margin-top:20px}
      `}</style>
    </PageFrame>
  );
}
