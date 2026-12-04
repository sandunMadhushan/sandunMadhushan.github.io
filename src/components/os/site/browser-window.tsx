"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, GitFork, Globe, Lock, RotateCw, Star } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { MarkdownContent } from "@/components/markdown-content";
import type { OsProfile, OsSocial } from "@/lib/os-data";

type GhUser = { login: string; name: string | null; bio: string | null; avatar: string; followers: number; following: number; publicRepos: number; location: string | null; url: string; company: string | null; blog: string | null };
type GhRepo = { name: string; description: string | null; stars: number; forks: number; language: string | null; updated: string; url: string };
type GhFull = { user: GhUser; repos: GhRepo[] };
type GhRepoFull = { repo: GhRepo & { topics: string[]; homepage: string | null; license: string | null }; readme: string };

const MONO = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" } as const;
const LANG: Record<string, string> = { TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572a5", Java: "#b07219", Dart: "#00b4ab", Kotlin: "#a97bff", Rust: "#dea584", HTML: "#e34c26", CSS: "#563d7c", Go: "#00add8" };

export function githubUser(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname !== "github.com" && u.hostname !== "www.github.com") return null;
    return u.pathname.split("/").filter(Boolean)[0] ?? null;
  } catch {
    return null;
  }
}

function ago(iso: string) {
  const d = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000));
  return d < 30 ? `${d}d ago` : d < 365 ? `${Math.round(d / 30)}mo ago` : `${Math.round(d / 365)}y ago`;
}

function fixReadme(md: string, user: string, repo: string) {
  const raw = (p: string) => `https://raw.githubusercontent.com/${user}/${repo}/HEAD/${p.replace(/^\.?\//, "")}`;
  return md
    .replace(/(!\[[^\]]*\]\()(?!https?:|data:|#)([^)\s]+)/g, (_m, a, p) => `${a}${raw(p)}`)
    .replace(/(<(?:img|source|video)[^>]*\ssrc=")(?!https?:|data:)([^"]+)"/g, (_m, a, p) => `${a}${raw(p)}"`);
}

function GithubView({ user, onOpenExternal }: { user: string; onOpenExternal: (u: string) => void }) {
  const [data, setData] = useState<GhFull | null>(null);
  const [repo, setRepo] = useState<string | null>(null);
  const [detail, setDetail] = useState<GhRepoFull | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/os/github?user=${encodeURIComponent(user)}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Could not load GitHub");
        return j as GhFull;
      })
      .then((j) => alive && setData(j))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    if (!repo) return;
    let alive = true;
    fetch(`/api/os/github?user=${encodeURIComponent(user)}&repo=${encodeURIComponent(repo)}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Could not load repository");
        return j as GhRepoFull;
      })
      .then((j) => alive && setDetail(j))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [user, repo]);

  if (error) return <Notice title="GitHub didn't load" text={error} href={`https://github.com/${user}`} onOpen={onOpenExternal} />;
  if (!data) return <Loading label="Loading GitHub" />;

  if (repo) {
    return (
      <div style={{ padding: "18px 22px 30px", display: "flex", flexDirection: "column", gap: 14, maxWidth: 820 }}>
        <button type="button" onClick={() => (setRepo(null), setDetail(null))} className="osb-link" style={{ alignSelf: "flex-start", display: "flex", gap: 6, alignItems: "center" }}>
          <ArrowLeft size={13} aria-hidden /> {data.user.login}
        </button>
        {!detail ? (
          <div role="status" style={{ display: "flex", flexDirection: "column", gap: 12 }}><div className="os-skel" style={{ height: 26, width: "55%" }} /><div className="os-skel" style={{ height: 14, width: "80%" }} /><div className="os-skel" style={{ height: 220, borderRadius: 14 }} /></div>
        ) : (
          <>
            <h2 style={{ margin: 0, fontSize: 24, letterSpacing: "-0.02em" }}>
              {data.user.login} / <b>{detail.repo.name}</b>
            </h2>
            {detail.repo.description ? <p style={{ margin: 0, color: "#cfcee0", lineHeight: 1.6 }}>{detail.repo.description}</p> : null}
            <div style={{ ...MONO, display: "flex", flexWrap: "wrap", gap: 14, fontSize: 12, color: "#a9a8bd" }}>
              {detail.repo.language ? <span>● {detail.repo.language}</span> : null}
              <span><Star size={12} style={{ verticalAlign: -2 }} aria-hidden /> {detail.repo.stars}</span>
              <span><GitFork size={12} style={{ verticalAlign: -2 }} aria-hidden /> {detail.repo.forks}</span>
              {detail.repo.license ? <span>{detail.repo.license}</span> : null}
              <span>updated {ago(detail.repo.updated)}</span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="osb-btn" onClick={() => onOpenExternal(detail.repo.url)}>Open on GitHub ↗</button>
              {detail.repo.homepage ? <button type="button" className="osb-btn" onClick={() => onOpenExternal(detail.repo.homepage!)}>Website ↗</button> : null}
            </div>
            {detail.readme ? (
              <div style={{ marginTop: 8, padding: "6px 22px 22px", borderRadius: 14, background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.07)" }} className="osb-md">
                <MarkdownContent content={fixReadme(detail.readme, user, repo)} />
              </div>
            ) : null}
          </>
        )}
      </div>
    );
  }

  const u = data.user;
  return (
    <div style={{ padding: "22px 22px 30px", display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- GitHub avatar */}
        <img src={u.avatar} alt={u.login} width={84} height={84} style={{ borderRadius: "50%", border: "1px solid rgba(255,255,255,.15)" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
          <h2 style={{ margin: 0, fontSize: 24, letterSpacing: "-0.02em" }}>{u.name ?? u.login}</h2>
          <span style={{ ...MONO, fontSize: 12.5, color: "#8d8ca3" }}>@{u.login}{u.location ? ` · ${u.location}` : ""}</span>
          {u.bio ? <span style={{ fontSize: 14, color: "#cfcee0", maxWidth: 520 }}>{u.bio}</span> : null}
          <span style={{ ...MONO, fontSize: 12, color: "#a9a8bd" }}>{u.followers} followers · {u.following} following · {u.publicRepos} repositories</span>
        </div>
        <button type="button" className="osb-btn" style={{ marginLeft: "auto" }} onClick={() => onOpenExternal(u.url)}>Open on GitHub ↗</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: 10 }}>
        {data.repos.map((r) => (
          <button key={r.name} type="button" onClick={() => setRepo(r.name)} className="osb-repo">
            <span style={{ fontSize: 14.5, fontWeight: 600, color: "#b9beff" }}>{r.name}</span>
            <span style={{ fontSize: 13, lineHeight: 1.5, color: "#a9a8bd", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", minHeight: 38 }}>{r.description ?? "No description"}</span>
            <span style={{ ...MONO, display: "flex", gap: 12, fontSize: 11.5, color: "#8d8ca3" }}>
              {r.language ? <span><span style={{ color: LANG[r.language] ?? "#8b93ff" }}>●</span> {r.language}</span> : null}
              <span>★ {r.stars}</span>
              <span style={{ marginLeft: "auto" }}>{ago(r.updated)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Loading({ label, rows = 6 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} style={{ padding: "22px", display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <div className="os-skel" style={{ width: 84, height: 84, borderRadius: "50%", flexShrink: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
          <div className="os-skel" style={{ height: 20, width: "45%" }} />
          <div className="os-skel" style={{ height: 12, width: "30%" }} />
          <div className="os-skel" style={{ height: 12, width: "60%" }} />
        </div>
        <span className="os-spinner" aria-hidden />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: 10 }}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="os-skel" style={{ height: 104, borderRadius: 12 }} />
        ))}
      </div>
    </div>
  );
}

function Notice({ title, text, href, onOpen }: { title: string; text: string; href: string; onOpen: (u: string) => void }) {
  return (
    <div style={{ padding: "60px 28px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <Globe size={34} aria-hidden style={{ opacity: 0.6 }} />
      <h2 style={{ margin: 0, fontSize: 20 }}>{title}</h2>
      <p style={{ margin: 0, maxWidth: 420, fontSize: 14, lineHeight: 1.6, color: "#a9a8bd" }}>{text}</p>
      <button type="button" className="osb-btn" onClick={() => onOpen(href)}>Open in a new tab ↗</button>
    </div>
  );
}

/** Shown when a site (LinkedIn, Facebook…) forbids being framed: a profile card that links out. */
function ProfileCard({ social, profile, onOpen }: { social: OsSocial; profile: OsProfile; onOpen: (u: string) => void }) {
  return (
    <div style={{ padding: "48px 24px", display: "flex", justifyContent: "center" }}>
      <div style={{ width: "min(440px,100%)", padding: 26, borderRadius: 18, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.09)", display: "flex", flexDirection: "column", alignItems: "center", gap: 12, textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- portrait may be remote */}
        <img src={profile.portrait} alt={profile.name} width={88} height={88} style={{ width: 88, height: 88, borderRadius: "50%", objectFit: "cover", objectPosition: "center 18%", border: "1px solid rgba(255,255,255,.15)" }} />
        <h2 style={{ margin: 0, fontSize: 22, letterSpacing: "-0.02em" }}>{profile.name}</h2>
        <span style={{ fontSize: 14, color: "#cfcee0" }}>{profile.role} · {profile.location}</span>
        <span style={{ ...MONO, fontSize: 12, color: "#8d8ca3" }}>{social.label}</span>
        <button type="button" className="osb-btn" style={{ marginTop: 6 }} onClick={() => onOpen(social.url)}>View profile on {social.label} ↗</button>
        <p style={{ margin: "6px 0 0", fontSize: 12, lineHeight: 1.55, color: "#8d8ca3" }}>{social.label} doesn&apos;t allow its pages to be shown inside other sites, so the profile opens in a new tab.</p>
      </div>
    </div>
  );
}

function WebView({ url, reloadKey, onOpenExternal, social, profile }: { url: string; reloadKey: number; onOpenExternal: (u: string) => void; social: OsSocial; profile: OsProfile }) {
  const [state, setState] = useState<{ url: string; ok: boolean | null; reason: string }>({ url: "", ok: null, reason: "" });
  useEffect(() => {
    let alive = true;
    fetch(`/api/os/embeddable?url=${encodeURIComponent(url)}`)
      .then((r) => r.json())
      .then((j: { embeddable: boolean; reason?: string }) => alive && setState({ url, ok: j.embeddable, reason: j.reason ?? "" }))
      .catch(() => alive && setState({ url, ok: false, reason: "Couldn't reach this site right now." }));
    return () => {
      alive = false;
    };
  }, [url, reloadKey]);
  if (state.url !== url || state.ok === null) return <Loading label="Loading page" rows={3} />;
  if (!state.ok) {
    if (social.platform === "blog") return <Notice title="The blog can't open here yet" text={state.reason + " If it's your own site, allow madhushan.me in its frame-ancestors header and it will appear right here."} href={url} onOpen={onOpenExternal} />;
    return <ProfileCard social={social} profile={profile} onOpen={onOpenExternal} />;
  }
  return <iframe key={reloadKey} src={url} title={url} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" style={{ width: "100%", height: "100%", border: 0, background: "#fff", display: "block" }} />;
}

/** Body of the OS "browser" window: a tab per social link, native GitHub, framed pages elsewhere. */
export function BrowserBody({ socials, tab, onTab, profile }: { socials: OsSocial[]; tab: string; onTab: (platform: string) => void; profile: OsProfile }) {
  const [reload, setReload] = useState(0);
  const cur = socials.find((s) => s.platform === tab) ?? socials[0];
  const external = (u: string) => window.open(u, "_blank", "noopener");
  const ghFor = (s: OsSocial) => s.ghUser ?? githubUser(s.url);
  if (!cur) return <Notice title="Nothing to browse" text="Add links in the admin console." href="/" onOpen={external} />;
  const gh = cur.ghUser ?? githubUser(cur.url);
  const shown = gh ? `github.com/${gh}` : cur.url.replace(/^https?:\/\//, "");

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", gap: 4, padding: "8px 10px 0", overflowX: "auto", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
        {socials.map((s) => (
          <button key={s.platform} type="button" aria-pressed={s.platform === cur.platform} onClick={() => onTab(s.platform)} className="osb-tab">
            {ghFor(s) ? <SiGithub size={12} aria-hidden /> : <Globe size={12} aria-hidden />}
            {s.label}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
        <button type="button" className="osb-icon" aria-label="Reload" onClick={() => setReload((n) => n + 1)}><RotateCw size={13} aria-hidden /></button>
        <div style={{ ...MONO, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 7, padding: "6px 12px", borderRadius: 999, background: "rgba(255,255,255,.07)", fontSize: 12, color: "#cfcee0", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
          <Lock size={11} aria-hidden style={{ flexShrink: 0, opacity: 0.7 }} />
          {shown}
        </div>
        <button type="button" className="osb-icon" aria-label="Open in new tab" onClick={() => external(gh ? `https://github.com/${gh}` : cur.url)}><ExternalLink size={13} aria-hidden /></button>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        {gh ? <GithubView key={`${gh}${reload}`} user={gh} onOpenExternal={external} /> : <WebView url={cur.url} reloadKey={reload} onOpenExternal={external} social={cur} profile={profile} />}
      </div>
      <style>{`
        .osb-tab{display:flex;align-items:center;gap:7px;padding:7px 14px;border:0;border-radius:9px 9px 0 0;background:transparent;color:#a9a8bd;font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}
        .osb-tab[aria-pressed=true]{background:rgba(255,255,255,.09);color:#ecebf3}
        .osb-icon{width:28px;height:28px;border:0;border-radius:8px;background:transparent;color:#cfcee0;cursor:pointer;display:grid;place-items:center}
        .osb-icon:hover{background:rgba(255,255,255,.1)}
        .osb-btn{padding:8px 14px;border:0;border-radius:9px;background:#5b63e6;color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
        .osb-btn:hover{background:#6d75f0}
        .osb-link{border:0;background:transparent;color:#b9beff;font:inherit;font-size:13px;cursor:pointer;padding:0}
        .osb-repo{display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);text-align:left;cursor:pointer;color:inherit;font:inherit}
        .osb-repo:hover{border-color:rgba(139,147,255,.5);background:rgba(255,255,255,.06)}
        .osb-md img,.osb-md video{max-width:100%;height:auto;border-radius:10px}
      `}</style>
    </div>
  );
}

