"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ProjectCover } from "./bits";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

/** Case-study hero image: clip-reveal on load, gentle parallax while scrolling. */
export function CaseHero({ src, title, categories }: { src: string | null; title: string; categories: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(el, { clipPath: "inset(12% 8% 12% 8% round 18px)", opacity: 0.4, duration: 1.2, ease: "expo.out", delay: 0.4, clearProps: "clipPath" });
      const media = el.querySelector("img, span");
      if (media)
        gsap.fromTo(media, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.04, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} style={{ margin: "0 clamp(16px,3vw,40px)" }}>
      <ProjectCover
        src={src}
        title={title}
        categories={categories}
        ratio="16/8"
        radius={18}
        eager
        initialsSize="clamp(80px,14vw,200px)"
        style={{ border: "1px solid rgba(255,255,255,.08)" }}
      />
    </div>
  );
}
