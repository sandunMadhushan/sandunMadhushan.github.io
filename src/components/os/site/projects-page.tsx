"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { Flip } from "gsap/all";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { pad2 } from "./apps";
import { ProjectCover } from "./bits";
import { useOs } from "./os-context";
import { EYEBROW, PageFrame, SplitHeadline } from "./page-frame";

if (typeof window !== "undefined") gsap.registerPlugin(Flip, ScrollTrigger);

export function ProjectsPage() {
  const { data } = useOs();
  const projects = data.projects;
  const [filter, setFilter] = useState("All");
  const gridRef = useRef<HTMLElement>(null);
  const shownRef = useRef<HTMLSpanElement>(null);
  const tilted = useRef<HTMLElement | null>(null);

  // Cover tilt follows the pointer.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(pointer: coarse)").matches) return;
    const reset = (c: HTMLElement) => gsap.to(c.querySelector("[data-cover]"), { rotateX: 0, rotateY: 0, scale: 1, duration: 0.6, ease: "power3.out" });
    const onMove = (e: PointerEvent) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>("[data-card]");
      if (tilted.current && tilted.current !== c) {
        reset(tilted.current);
        tilted.current = null;
      }
      if (!c) return;
      const b = c.getBoundingClientRect();
      gsap.to(c.querySelector("[data-cover]"), {
        rotateY: ((e.clientX - b.left) / b.width - 0.5) * 10,
        rotateX: -((e.clientY - b.top) / b.height - 0.5) * 10,
        scale: 1.02,
        transformPerspective: 900,
        duration: 0.5,
        ease: "power3.out",
      });
      tilted.current = c;
    };
    const onLeave = () => {
      if (tilted.current) reset(tilted.current);
      tilted.current = null;
    };
    grid.addEventListener("pointermove", onMove);
    grid.addEventListener("pointerleave", onLeave);
    return () => {
      grid.removeEventListener("pointermove", onMove);
      grid.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  function choose(f: string) {
    if (f === filter || !gridRef.current) return;
    const cards = Array.from(gridRef.current.querySelectorAll<HTMLElement>("[data-card]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = reduce ? null : Flip.getState(cards);
    let shown = 0;
    cards.forEach((c) => {
      const ok = f === "All" || (c.dataset.cats ?? "").split("|").includes(f);
      c.style.display = ok ? "flex" : "none";
      if (ok) {
        shown++;
        gsap.set(c, { opacity: 1, y: 0, scale: 1 });
      }
    });
    if (shownRef.current) shownRef.current.textContent = `${shown} shown`;
    if (state)
      Flip.from(state, {
        duration: 0.7,
        ease: "expo.inOut",
        absolute: true,
        scale: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.6, ease: "expo.out" }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.35 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    setFilter(f);
  }

  return (
    <PageFrame label="Projects" title={`~/projects — ${projects.length} items`} windowHref="/?open=projects" aside={{ href: "/skills", label: "Skills →" }}>
      <section
        style={{
          padding: "clamp(28px,5vw,64px) clamp(28px,5vw,64px) 28px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))",
          gap: 28,
          alignItems: "end",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span style={{ ...EYEBROW, color: "#f0b44c" }}>Index of work — {projects.length} total</span>
          <SplitHeadline lines={["Selected", "Works"]} accent="#f0b44c" size="clamp(54px,8vw,124px)" />
        </div>
        <p data-in="" style={{ margin: 0, maxWidth: 480, fontSize: 16.5, lineHeight: 1.65, color: "#cfcee0", textWrap: "pretty" }}>
          Coursework highlights, personal builds, and experiments from my journey as a Software Engineering student—full-stack web apps with clear structure and attention to UX.
        </p>
      </section>

      <div
        data-in=""
        style={{
          position: "sticky",
          top: 76,
          zIndex: 4,
          margin: "0 clamp(16px,3vw,40px)",
          padding: 10,
          borderRadius: 14,
          background: "rgba(26,27,44,.9)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          border: "1px solid rgba(255,255,255,.08)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <div role="group" aria-label="Filter projects" style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {data.filters.map((f) => {
            const on = filter === f;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                onClick={() => choose(f)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  padding: "8px 14px",
                  border: 0,
                  borderRadius: 9,
                  fontSize: 13.5,
                  fontWeight: 500,
                  cursor: "pointer",
                  transition: "background-color .25s,color .25s",
                  background: on ? "#f0b44c" : "transparent",
                  color: on ? "#231703" : "#ecebf3",
                }}
              >
                {f}
                <span className="os-mono" style={{ fontSize: 10.5, opacity: 0.6 }}>
                  {f === "All" ? projects.length : projects.filter((p) => p.categories.includes(f)).length}
                </span>
              </button>
            );
          })}
        </div>
        <span ref={shownRef} className="os-mono" style={{ padding: "0 8px", fontSize: 11.5, color: "#a9a8bd" }}>
          {projects.length} shown
        </span>
      </div>

      <section
        ref={gridRef}
        style={{
          padding: "20px clamp(16px,3vw,40px) clamp(28px,4vw,48px)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,340px),1fr))",
          gap: 14,
        }}
      >
        {projects.map((p, i) => (
          <Link key={p.slug} href={`/projects/${p.slug}`} data-card="" data-cats={p.categories.join("|")} className="osp-card">
            <ProjectCover src={p.cover} title={p.title} categories={p.categories} dataAttr="data-cover" eager={i < 3}>
              <span className="os-mono osp-num">{pad2(i + 1)}</span>
              {p.featured ? <span className="os-mono osp-feat">Featured</span> : null}
            </ProjectCover>
            <div style={{ display: "flex", flexDirection: "column", gap: 9, padding: "0 8px" }}>
              <span style={{ ...EYEBROW, fontSize: 11, letterSpacing: ".05em", color: "#f0b44c" }}>{p.categories.join(" · ")}</span>
              <h2 style={{ margin: 0, fontSize: 21, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.15 }}>{p.title}</h2>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "#a9a8bd", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                {p.description}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 2 }}>
                {p.tech.slice(0, 6).map((t) => (
                  <span key={t} className="os-mono" style={{ padding: "4px 9px", borderRadius: 7, background: "rgba(255,255,255,.07)", fontSize: 10.5, color: "#cfcee0" }}>
                    {t}
                  </span>
                ))}
                {p.tech.length > 6 ? (
                  <span className="os-mono" style={{ padding: "4px 9px", fontSize: 10.5, color: "#8d8ca3" }}>
                    +{p.tech.length - 6}
                  </span>
                ) : null}
              </div>
              <span style={{ marginTop: 6, fontSize: 13, fontWeight: 500, color: "#f7cf86" }}>Open case study →</span>
            </div>
          </Link>
        ))}
        {projects.length === 0 ? <p style={{ color: "#a9a8bd" }}>Projects are on their way.</p> : null}
      </section>

      <style>{`
        .osp-card{position:relative;display:flex;flex-direction:column;gap:14px;padding:10px 10px 20px;border-radius:18px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);color:#ecebf3;transition:border-color .3s,background-color .3s}
        .osp-card:hover{border-color:rgba(240,180,76,.45);background:rgba(255,255,255,.055);color:#ecebf3}
        .osp-num{position:absolute;top:12px;left:14px;font-size:11px;color:#ecebf3;text-shadow:0 1px 4px rgba(0,0,0,.85);z-index:1}
        .osp-feat{position:absolute;top:10px;right:10px;padding:4px 10px;border-radius:999px;background:#f0b44c;color:#231703;font-size:10.5px;text-transform:uppercase;z-index:1}
      `}</style>
    </PageFrame>
  );
}
