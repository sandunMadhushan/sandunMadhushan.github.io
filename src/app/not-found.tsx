import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

const LINKS = [
  { href: "/", label: "Desktop" },
  { href: "/projects", label: "Projects" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function NotFound() {
  return (
    <div className="os-root" style={{ display: "grid", placeItems: "center", padding: 16 }}>
      <main
        id="main"
        className="os-window"
        style={{ width: "min(560px,100%)", borderRadius: 16, overflow: "hidden" }}
      >
        <div style={{ height: 40, display: "flex", alignItems: "center", gap: 8, padding: "0 14px", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#ff5f57" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#febc2e" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#28c840" }} />
          <span className="os-mono" style={{ flex: 1, textAlign: "center", fontSize: 12, opacity: 0.75, marginRight: 52 }}>
            sandun@os — zsh
          </span>
        </div>
        <div className="os-mono" style={{ padding: "22px 22px 26px", fontSize: 13, lineHeight: 1.8 }}>
          <div style={{ color: "#3ddc84" }}>sandun@os ~ $ open this-page</div>
          <div style={{ color: "#ff8a7a" }}>zsh: no such file or directory — 404</div>
          <h1 style={{ margin: "18px 0 6px", fontFamily: "var(--font-geist), system-ui, sans-serif", fontSize: 44, fontWeight: 600, letterSpacing: "-0.04em", lineHeight: 1 }}>
            Page not found.
          </h1>
          <p style={{ margin: "0 0 18px", fontFamily: "var(--font-geist), system-ui, sans-serif", fontSize: 15, color: "#a9a8bd" }}>
            The link may be old, or the page moved. Try one of these instead:
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="os-btn os-btn-ghost">
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
