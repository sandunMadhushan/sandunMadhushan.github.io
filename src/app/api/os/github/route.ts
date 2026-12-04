import { NextResponse } from "next/server";

const CACHE = { "Cache-Control": "public, max-age=120, s-maxage=600, stale-while-revalidate=3600" };

export const revalidate = 600;

const API = "https://api.github.com";

function headers(raw = false): HeadersInit {
  const h: Record<string, string> = { Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "portfolio-os" };
  const t = process.env.GITHUB_TOKEN?.trim();
  if (t) h.Authorization = `Bearer ${t}`;
  return h;
}

const NAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[\w.-]{1,100}$/;

/** Public read-only GitHub data for the in-OS browser (profile, repos, README). */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const user = sp.get("user") ?? "";
  const repo = sp.get("repo");
  if (!NAME.test(user) || (repo && !REPO.test(repo))) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  try {
    if (repo) {
      const [meta, readme] = await Promise.all([
        fetch(`${API}/repos/${user}/${repo}`, { headers: headers(), next: { revalidate: 600 } }),
        fetch(`${API}/repos/${user}/${repo}/readme`, { headers: headers(true), next: { revalidate: 600 } }),
      ]);
      if (!meta.ok) return NextResponse.json({ error: "Repository not found" }, { status: meta.status });
      const m = await meta.json();
      return NextResponse.json(
        {
        repo: { name: m.name, description: m.description, stars: m.stargazers_count, forks: m.forks_count, language: m.language, topics: m.topics ?? [], url: m.html_url, homepage: m.homepage, updated: m.pushed_at, license: m.license?.spdx_id ?? null },
        readme: readme.ok ? (await readme.text()).slice(0, 60_000) : "",
        },
        { headers: CACHE },
      );
    }
    const [u, r] = await Promise.all([
      fetch(`${API}/users/${user}`, { headers: headers(), next: { revalidate: 600 } }),
      fetch(`${API}/users/${user}/repos?per_page=100&sort=pushed`, { headers: headers(), next: { revalidate: 600 } }),
    ]);
    if (!u.ok) return NextResponse.json({ error: u.status === 403 ? "GitHub rate limit reached — try again shortly." : "User not found" }, { status: u.status });
    const p = await u.json();
    const repos = r.ok ? ((await r.json()) as Record<string, unknown>[]) : [];
    return NextResponse.json(
      {
      user: { login: p.login, name: p.name, bio: p.bio, avatar: p.avatar_url, followers: p.followers, following: p.following, publicRepos: p.public_repos, location: p.location, url: p.html_url, company: p.company, blog: p.blog },
      repos: repos
        .filter((x) => !x.fork)
        .slice(0, 30)
        .map((x) => ({ name: x.name, description: x.description, stars: x.stargazers_count, forks: x.forks_count, language: x.language, updated: x.pushed_at, url: x.html_url })),
      },
      { headers: CACHE },
    );
  } catch {
    return NextResponse.json({ error: "Could not reach GitHub." }, { status: 502 });
  }
}
