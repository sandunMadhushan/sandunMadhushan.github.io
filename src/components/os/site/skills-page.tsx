"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { pad2 } from "./apps";
import { SkillBadge } from "./bits";
import { useOs } from "./os-context";
import { EYEBROW, PageFrame, SplitHeadline } from "./page-frame";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export function SkillsPage() {
  const { data } = useOs();
  const layers = data.skills;
  const [tab, setTab] = useState(layers[0]?.id ?? "");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      if (!reduce) {
        gsap.from("[data-code-line]", { opacity: 0, x: -12, duration: 0.5, ease: "power3.out", stagger: 0.08, delay: 0.8 });
        gsap.to("[data-caret]", { opacity: 0, duration: 0.5, repeat: -1, yoyo: true, ease: "steps(1)" });
      }
      root.querySelectorAll<HTMLElement>("[data-layer]").forEach((sec) =>
        ScrollTrigger.create({ trigger: sec, start: "top 55%", end: "bottom 55%", onToggle: (s) => s.isActive && setTab(sec.dataset.layer ?? "") }),
      );
    }, root);
    const onMove = (e: PointerEvent) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>("[data-skill]");
      if (!c) return;
      const b = c.getBoundingClientRect();
      c.style.setProperty("--mx", `${e.clientX - b.left}px`);
      c.style.setProperty("--my", `${e.clientY - b.top}px`);
    };
    root.addEventListener("pointermove", onMove);
    return () => {
      ctx.revert();
      root.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div ref={rootRef}>
      <PageFrame label="Skills" title={`skills.json — ${data.skillCount} entries`} mono windowHref="/?open=skills" aside={{ href: "/contact", label: "Contact →" }}>
        <section
          style={{
            padding: "clamp(28px,5vw,64px)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))",
            gap: "clamp(28px,4vw,56px)",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <span style={{ ...EYEBROW, color: "#3fcf9a" }}>Capabilities — {data.skillCount} entries</span>
            <SplitHeadline lines={["Expertise", "& Tools"]} accent="#3fcf9a" size="clamp(52px,7vw,112px)" />
            <p data-in="" style={{ margin: 0, maxWidth: 480, fontSize: 16.5, lineHeight: 1.65, color: "#cfcee0", textWrap: "pretty" }}>
              Tools and languages I use in coursework and personal projects as I grow toward a career in software engineering—frontend, backend, and everything in between.
            </p>
          </div>
          <div data-in="" className="os-mono" style={{ borderRadius: 14, background: "rgba(6,7,14,.6)", border: "1px solid rgba(255,255,255,.08)", overflow: "hidden", fontSize: 13, lineHeight: 1.8 }}>
            <div style={{ display: "flex", gap: 6, padding: "10px 14px", borderBottom: "1px solid rgba(255,255,255,.06)", fontSize: 11.5, color: "#8d8ca3" }}>
              <span style={{ padding: "3px 9px", borderRadius: 6, background: "rgba(63,207,154,.15)", color: "#8ff0c4" }}>stack.json</span>
            </div>
            <div style={{ padding: "14px 18px", overflowX: "auto" }}>
              <div style={{ color: "#8d8ca3" }}>{"{"}</div>
              {layers.map((c, i) => (
                <div key={c.id} data-code-line="" style={{ paddingLeft: 18, whiteSpace: "nowrap" }}>
                  <span style={{ color: "#b9beff" }}>&quot;{c.id}&quot;</span>
                  <span style={{ color: "#8d8ca3" }}>: </span>
                  <span style={{ color: "#f0d28a" }}>{pad2(c.items.length)}</span>
                  <span style={{ color: "#8d8ca3" }}>{i < layers.length ? "," : ""}</span>{" "}
                  <span style={{ color: "#55546a" }}>{`// ${c.title}`}</span>
                </div>
              ))}
              <div style={{ paddingLeft: 18 }}>
                <span style={{ color: "#b9beff" }}>&quot;focus&quot;</span>
                <span style={{ color: "#8d8ca3" }}>: </span>
                <span style={{ color: "#7ff0b0" }}>&quot;TypeScript · React · Node.js&quot;</span>
              </div>
              <div>
                <span style={{ color: "#8d8ca3" }}>{"}"}</span>
                <span data-caret="" style={{ display: "inline-block", width: 8, height: 15, marginLeft: 4, background: "#3fcf9a", verticalAlign: "middle" }} />
              </div>
            </div>
          </div>
        </section>

        <nav
          data-in=""
          aria-label="Skill layers"
          style={{
            position: "sticky",
            top: 76,
            zIndex: 4,
            margin: "0 clamp(16px,3vw,40px)",
            padding: 8,
            borderRadius: 14,
            background: "rgba(26,27,44,.9)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            border: "1px solid rgba(255,255,255,.08)",
            display: "flex",
            gap: 4,
            overflowX: "auto",
            scrollbarWidth: "none",
          }}
        >
          {layers.map((c, i) => {
            const on = tab === c.id;
            return (
              <a
                key={c.id}
                href={`#${c.id}`}
                aria-current={on ? "true" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById(c.id);
                  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 130, behavior: "smooth" });
                }}
                style={{
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 14px",
                  borderRadius: 9,
                  fontSize: 13.5,
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                  transition: "background-color .25s,color .25s",
                  background: on ? "#3fcf9a" : "transparent",
                  color: on ? "#04190f" : "#ecebf3",
                }}
              >
                <span className="os-mono" style={{ fontSize: 10.5, opacity: 0.6 }}>
                  {pad2(i + 1)}
                </span>
                {c.title}
              </a>
            );
          })}
        </nav>

        <div style={{ padding: "16px clamp(16px,3vw,40px) clamp(16px,3vw,40px)", display: "flex", flexDirection: "column", gap: "clamp(40px,5vw,64px)" }}>
          {layers.map((c, i) => (
            <section key={c.id} id={c.id} data-layer={c.id} style={{ scrollMarginTop: 140, display: "flex", flexDirection: "column", gap: 18, paddingTop: 24 }}>
              <div
                data-reveal=""
                style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 12, padding: "0 8px 14px", borderBottom: "1px solid rgba(255,255,255,.07)" }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <span style={{ ...EYEBROW, fontSize: 11, color: "#a9a8bd" }}>
                    <span style={{ color: "#3fcf9a" }}>{pad2(i + 1)}</span> {c.eyebrow}
                  </span>
                  <h2 style={{ margin: 0, fontSize: "clamp(28px,3vw,44px)", fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1 }}>{c.title}</h2>
                </div>
                <span style={{ fontSize: "clamp(28px,3vw,44px)", fontWeight: 300, color: "#7d7c94", lineHeight: 1 }}>{pad2(c.items.length)}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,240px),1fr))", gap: 10 }}>
                {c.items.map((it) => (
                  <div key={it.name} data-skill="" className="osk-card">
                    <SkillBadge name={it.name} icon={it.icon} size={40} />
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 600 }}>{it.name}</h3>
                      <span style={{ fontSize: 13.5, lineHeight: 1.5, color: "#a9a8bd" }}>{it.d}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <div
            data-reveal=""
            style={{
              padding: "clamp(24px,4vw,48px)",
              borderRadius: 18,
              background: "#3fcf9a",
              color: "#04190f",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: 20,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 720 }}>
              <span style={EYEBROW}>Current specialization</span>
              <p style={{ margin: 0, fontSize: "clamp(26px,3vw,44px)", fontWeight: 600, letterSpacing: "-0.035em", lineHeight: 1.05, textWrap: "balance" }}>{data.profile.specialization}</p>
            </div>
            <Link href="/projects" className="osk-cta">
              View case studies →
            </Link>
          </div>
        </div>
        <style>{`
          .osk-card{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:14px;padding:20px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:radial-gradient(260px circle at var(--mx,-300px) var(--my,-300px),rgba(63,207,154,.16),transparent 70%),rgba(255,255,255,.035)}
          .osk-cta{padding:14px 22px;border-radius:12px;background:#04190f;color:#ecebf3;font-size:14.5px;font-weight:500}
          .osk-cta:hover{color:#8ff0c4}
        `}</style>
      </PageFrame>
    </div>
  );
}
