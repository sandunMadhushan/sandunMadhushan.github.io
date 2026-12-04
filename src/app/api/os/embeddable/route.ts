import { NextResponse } from "next/server";
import { getSocialLinks } from "@/lib/queries";

export const dynamic = "force-dynamic";

/**
 * Can this URL be shown inside the OS browser's iframe? Only your own social links and
 * madhushan.me hosts are probed (never arbitrary URLs), then X-Frame-Options / CSP are read.
 */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("url") ?? "";
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return NextResponse.json({ embeddable: false, reason: "Invalid address" }, { status: 400 });
  }
  const links = await getSocialLinks();
  const hosts = new Set(links.flatMap((l) => { try { return [new URL(l.url).hostname]; } catch { return []; } }));
  const ok = u.protocol === "https:" && (hosts.has(u.hostname) || u.hostname === "madhushan.me" || u.hostname.endsWith(".madhushan.me"));
  if (!ok) return NextResponse.json({ embeddable: false, reason: "Address not allowed" }, { status: 403 });

  try {
    const res = await fetch(u.href, { redirect: "follow", signal: AbortSignal.timeout(7000), headers: { "User-Agent": "portfolio-os-probe" } });
    const finalHost = new URL(res.url).hostname;
    if (!(hosts.has(finalHost) || finalHost === "madhushan.me" || finalHost.endsWith(".madhushan.me")))
      return NextResponse.json({ embeddable: false, reason: "This link redirects to another site that can't be shown here." });
    const xfo = (res.headers.get("x-frame-options") ?? "").toLowerCase();
    const csp = res.headers.get("content-security-policy") ?? "";
    const fa = /frame-ancestors([^;]*)/i.exec(csp)?.[1] ?? "";
    const blocked = xfo.includes("deny") || xfo.includes("sameorigin") || (fa && !/\*|madhushan\.me/.test(fa));
    return NextResponse.json({ embeddable: res.ok && !blocked, url: res.url, reason: blocked ? "This site doesn't allow being shown inside other pages." : res.ok ? "" : `The site answered with ${res.status}.` });
  } catch {
    return NextResponse.json({ embeddable: false, reason: "Couldn't reach this site right now." });
  }
}
