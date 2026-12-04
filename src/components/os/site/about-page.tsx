"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EYEBROW, pad2 } from "./apps";
import { useOs } from "./os-context";
import { PageFrame } from "./page-frame";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const ACCENT = "#8b93ff";

/** Splits the headline so the word "full-stack" (or the last two words) carry the light accent. */
function headlineParts(h: string): [string, string] {
  const i = h.toLowerCase().indexOf("full-stack");
  if (i > 0) return [h.slice(0, i).trim(), h.slice(i).trim()];
  const words = h.split(" ");
  return words.length > 3 ? [words.slice(0, -2).join(" "), words.slice(-2).join(" ")] : [h, ""];
}

export function AboutPage() {
  const { data } = useOs();
  const P = data.profile;
  const [a, b] = headlineParts(P.headline);
  const statsRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      statsRef.current?.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const n = Number(el.dataset.count) || 0;
        if (!n) return;
        const suf = el.dataset.suffix ?? "";
        const o = { v: 0 };
        gsap.to(o, {
          v: n,
          duration: 1.4,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 95%", once: true },
          onUpdate: () => void (el.textContent = `${Math.round(o.v)}${suf}`),
        });
      });
      if (lineRef.current)
        gsap.fromTo(lineRef.current, { scaleY: 0 }, { scaleY: 1, ease: "none", transformOrigin: "top", scrollTrigger: { trigger: lineRef.current.parentElement, start: "top 75%", end: "bottom 60%", scrub: true } });
    });
    return () => ctx.revert();
  }, []);

  return (
    <PageFrame label="About" title="About.app" windowHref="/?open=about" aside={{ href: "/projects", label: "Projects →" }} maxWidth={1220}>
      <section
        style={{
          padding: "clamp(28px,5vw,64px)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))",
          gap: "clamp(28px,4vw,56px)",
          alignItems: "end",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <span data-in="" style={{ ...EYEBROW, display: "flex", alignItems: "center", gap: 8, color: ACCENT }}>
            {P.openToWork ? <span className="os-pulse" style={{ width: 7, height: 7, borderRadius: "50%", background: "#3ddc84" }} /> : null}
            {P.openToWork ? "Open to internships" : "About"} · {P.location}
          </span>
          <h1 style={{ margin: 0, fontSize: "clamp(44px,6.4vw,100px)", fontWeight: 600, lineHeight: 0.92, letterSpacing: "-0.055em", textWrap: "balance" }}>
            <span style={{ display: "block", overflow: "hidden", paddingBottom: ".06em" }}>
              <span data-w="" style={{ display: "inline-block" }}>
                {a}
              </span>
            </span>
            {b ? (
              <span style={{ display: "block", overflow: "hidden", paddingBottom: ".06em" }}>
                <span data-w="" style={{ display: "inline-block", fontWeight: 300, color: ACCENT }}>
                  {b}
                </span>
              </span>
            ) : null}
          </h1>
          <p data-in="" style={{ margin: 0, maxWidth: 560, fontSize: 17, lineHeight: 1.6, color: "#cfcee0", textWrap: "pretty" }}>
            {P.tagline}
          </p>
        </div>
        <div data-in="" style={{ display: "flex", gap: 18, alignItems: "center", padding: 18, borderRadius: 18, background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.08)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- portrait may be a remote URL */}
          <img
            src={P.portrait}
            alt={P.name}
            width={120}
            height={120}
            style={{ width: 120, height: 120, borderRadius: 28, objectFit: "cover", objectPosition: "center 18%", border: "1px solid rgba(255,255,255,.14)", flexShrink: 0 }}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
            <span style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.025em" }}>{P.name}</span>
            <span style={{ fontSize: 14, color: "#a9a8bd" }}>{P.role}</span>
            <span className="os-mono" style={{ fontSize: 12, color: "#8d8ca3" }}>
              {P.email}
            </span>
          </div>
        </div>
      </section>

      <section ref={statsRef} style={{ padding: "0 clamp(16px,3vw,40px)", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 12 }}>
        {data.stats.map((s) => (
          <div key={s.label} data-reveal="" style={{ padding: 22, borderRadius: 16, background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.08)", display: "flex", flexDirection: "column", gap: 8 }}>
            <span data-count={s.n} data-suffix={s.suffix} style={{ fontSize: "clamp(40px,4vw,60px)", fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
              {s.n ? `${s.n}${s.suffix}` : s.raw}
            </span>
            <span style={{ fontSize: 13.5, color: "#a9a8bd" }}>{s.label}</span>
          </div>
        ))}
      </section>

      <section
        style={{
          padding: "clamp(40px,6vw,80px) clamp(28px,5vw,64px)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,320px),1fr))",
          gap: "clamp(28px,4vw,56px)",
        }}
      >
        <div data-reveal="" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <span style={{ ...EYEBROW, color: ACCENT }}>01 — The story</span>
          {P.intro.map((p, i) => (
            <p key={i} style={{ margin: 0, fontSize: 17, lineHeight: 1.75, color: i === 0 ? "#dcdbe8" : "#b9b8cc", textWrap: "pretty" }}>
              {p}
            </p>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <span data-reveal="" style={{ ...EYEBROW, color: ACCENT }}>
            02 — How I work
          </span>
          {data.principles.map((pr, i) => (
            <div key={pr.t} data-reveal="" style={{ padding: 20, borderRadius: 14, background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.08)", display: "flex", gap: 14 }}>
              <span className="os-mono" style={{ fontSize: 12, color: ACCENT, paddingTop: 3 }}>
                {pad2(i + 1)}
              </span>
              <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 16, fontWeight: 600 }}>{pr.t}</span>
                <span style={{ fontSize: 14, lineHeight: 1.55, color: "#a9a8bd" }}>{pr.d}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: "0 clamp(28px,5vw,64px) clamp(40px,6vw,72px)", display: "flex", flexDirection: "column", gap: 18 }}>
        <span data-reveal="" style={{ ...EYEBROW, color: ACCENT }}>
          03 — Journey
        </span>
        <div style={{ position: "relative", paddingLeft: 28 }}>
          <span aria-hidden style={{ position: "absolute", left: 5, top: 8, bottom: 8, width: 1, background: "rgba(255,255,255,.1)" }} />
          <span ref={lineRef} aria-hidden style={{ position: "absolute", left: 5, top: 8, bottom: 8, width: 1, background: ACCENT }} />
          {data.timeline.map((e) => (
            <div key={e.title} data-reveal="" style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,160px),1fr))", gap: 12, padding: "18px 0", borderBottom: "1px solid rgba(255,255,255,.06)" }}>
              <span aria-hidden style={{ position: "absolute", left: -27, top: 24, width: 11, height: 11, borderRadius: "50%", background: "#090a18", border: `2px solid ${ACCENT}` }} />
              <span className="os-mono" style={{ fontSize: 12.5, color: ACCENT }}>
                {e.period}
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, gridColumn: "span 2" }}>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em" }}>{e.title}</h3>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "#a9a8bd" }}>{e.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div
        data-reveal=""
        style={{
          margin: "0 clamp(16px,3vw,40px) clamp(16px,3vw,40px)",
          padding: "clamp(24px,4vw,48px)",
          borderRadius: 18,
          background: "linear-gradient(135deg,#5b63e6,#7446dc)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 20,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 720 }}>
          <span style={{ ...EYEBROW, color: "#dcdcff" }}>Current specialization</span>
          <p style={{ margin: 0, fontSize: "clamp(26px,3vw,44px)", fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.05, textWrap: "balance" }}>{P.specialization}</p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <Link href="/projects" className="osa-cta">
            See the work →
          </Link>
          <Link href="/contact" className="osa-cta osa-cta-light">
            Say hello
          </Link>
        </div>
      </div>
      <style>{`
        .osa-cta{padding:14px 22px;border-radius:12px;background:rgba(9,10,24,.85);color:#ecebf3;font-size:14.5px;font-weight:500}
        .osa-cta:hover{background:#090a18;color:#fff}
        .osa-cta-light{background:#fff;color:#1a1b3a}
        .osa-cta-light:hover{background:#ecebf3;color:#1a1b3a}
      `}</style>
    </PageFrame>
  );
}
