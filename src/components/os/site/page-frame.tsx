"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
export { EYEBROW } from "./apps";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

/**
 * Entrance + scroll motion shared by every full page:
 * [data-frame] window rises, [data-w] headline words slide up, [data-in] stagger in,
 * [data-reveal] reveal on scroll, [data-chip]/[data-card]/[data-skill] batch in.
 */
export function usePageMotion(root: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const q = (s: string) => el.querySelectorAll(s);
      if (q("[data-frame]").length) gsap.from("[data-frame]", { opacity: 0, y: 40, scale: 0.98, duration: 0.9, ease: "expo.out", clearProps: "transform" });
      if (q("[data-w]").length) gsap.fromTo("[data-w]", { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, delay: 0.2 });
      if (q("[data-in]").length) gsap.from("[data-in]", { opacity: 0, y: 26, duration: 0.85, ease: "expo.out", stagger: 0.08, delay: 0.35 });
      q("[data-reveal]").forEach((r) => gsap.from(r, { opacity: 0, y: 34, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: r, start: "top 94%", once: true } }));
      (["[data-chip]", "[data-card]", "[data-skill]"] as const).forEach((sel) => {
        if (!q(sel).length) return;
        gsap.set(sel, { opacity: 0 });
        ScrollTrigger.batch(sel, {
          start: "top 96%",
          once: true,
          onEnter: (els) =>
            gsap.fromTo(
              els,
              { opacity: 0, y: sel === "[data-chip]" ? 0 : 34, scale: sel === "[data-chip]" ? 0.85 : 0.97 },
              { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: sel === "[data-chip]" ? "back.out(1.8)" : "expo.out", stagger: 0.05, overwrite: true },
            ),
        });
      });
    }, el);
    return () => ctx.revert();
  }, [root]);
}

const LIGHT: React.CSSProperties = { width: 12, height: 12, borderRadius: "50%", flexShrink: 0, display: "block" };

/** The glass "window" a full page lives in: traffic lights, title, a link on the right. */
export function PageFrame({
  label,
  title,
  windowHref,
  aside,
  maxWidth = 1280,
  stickyBar = true,
  mono = false,
  children,
}: {
  label: string;
  title: React.ReactNode;
  /** Yellow light: reopen this page as a window on the desktop. */
  windowHref: string;
  aside?: { href: string; label: string };
  maxWidth?: number;
  stickyBar?: boolean;
  mono?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  usePageMotion(ref);
  return (
    <div ref={ref} style={{ position: "relative", zIndex: 5, minHeight: "100vh", paddingTop: 46, paddingBottom: 110 }}>
      <article
        data-frame=""
        aria-label={label}
        style={{
          width: "calc(100% - 28px)",
          maxWidth,
          margin: "0 auto",
          borderRadius: 16,
          background: "rgba(18,19,32,.8)",
          backdropFilter: "blur(30px) saturate(1.5)",
          WebkitBackdropFilter: "blur(30px) saturate(1.5)",
          border: "1px solid rgba(255,255,255,.1)",
          boxShadow: "0 50px 120px -40px rgba(0,0,0,.85)",
          overflow: "clip",
        }}
      >
        <div
          style={{
            position: stickyBar ? "sticky" : "relative",
            top: 32,
            zIndex: 6,
            height: 44,
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "0 16px",
            background: "rgba(22,23,38,.92)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderBottom: "1px solid rgba(255,255,255,.07)",
            borderRadius: "16px 16px 0 0",
          }}
        >
          <Link href="/" aria-label="Close to desktop" title="Back to desktop" style={{ ...LIGHT, background: "#ff5f57" }} />
          <Link href={windowHref} aria-label="Open as a window" title="Open as window" style={{ ...LIGHT, background: "#febc2e" }} />
          <span aria-hidden style={{ ...LIGHT, background: "#28c840" }} />
          <span
            className={mono ? "os-mono" : undefined}
            style={{ flex: 1, textAlign: "center", fontSize: mono ? 12 : 13, fontWeight: 500, opacity: 0.85, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
          >
            {title}
          </span>
          {aside ? (
            <Link href={aside.href} className="osp-aside" style={{ fontSize: 12.5, color: "#a9a8bd", whiteSpace: "nowrap" }}>
              {aside.label}
            </Link>
          ) : null}
        </div>
        {children}
      </article>
      <style>{`.osp-aside:hover{color:#ecebf3 !important}`}</style>
    </div>
  );
}

/** Two-line display headline with the masked word-rise. */
export function SplitHeadline({ lines, accent, size }: { lines: [string, string]; accent: string; size: string }) {
  return (
    <h1 style={{ margin: 0, fontSize: size, fontWeight: 600, lineHeight: 0.88, letterSpacing: "-0.055em" }}>
      <span style={{ display: "block", overflow: "hidden", paddingBottom: ".06em" }}>
        <span data-w="" style={{ display: "inline-block" }}>
          {lines[0]}
        </span>
      </span>
      <span style={{ display: "block", overflow: "hidden", paddingBottom: ".06em" }}>
        <span data-w="" style={{ display: "inline-block", fontWeight: 300, color: accent }}>
          {lines[1]}
        </span>
      </span>
    </h1>
  );
}
