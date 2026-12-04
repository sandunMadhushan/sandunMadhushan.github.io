"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { WALLPAPERS } from "./apps";
import { useOs } from "./os-context";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAG =
  "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n" +
  "uniform float uTime;uniform vec2 uRes,uMouse;uniform vec3 uBase,uA,uB,uC;" +
  "float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}" +
  "float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}" +
  "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.02;a*=.5;}return v;}" +
  "void main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 p=uv*vec2(uRes.x/uRes.y,1.)*1.5;float t=uTime*.035;" +
  "vec2 q=vec2(fbm(p+t),fbm(p+vec2(5.2,1.3)-t));vec2 r=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*1.4),fbm(p+3.*q+vec2(8.3,2.8)-t));float f=fbm(p+2.4*r+(uMouse-.5)*.35);" +
  "vec3 col=uBase;col=mix(col,uA,smoothstep(.38,.8,f)*.9);col=mix(col,uB,smoothstep(.55,1.05,length(q))*.55);col=mix(col,uC,smoothstep(.62,1.,r.x)*.45);" +
  "col*=1.-.6*length(uv-vec2(.5,.55));col+=(hash(gl_FragCoord.xy+fract(uTime))-.5)*.02;gl_FragColor=vec4(col,1.);}";

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

type Palette = { base: number[]; a: number[]; b: number[]; c: number[] };

function cssFallback(i: number) {
  const w = WALLPAPERS[i] ?? WALLPAPERS[0];
  return `radial-gradient(80% 70% at 15% 10%, ${w.a}8c, transparent 60%), radial-gradient(70% 60% at 90% 90%, ${w.b}6b, transparent 60%), radial-gradient(50% 50% at 80% 15%, ${w.c}38, transparent 60%), ${w.base}`;
}

/** Animated fbm "liquid" wallpaper — plain WebGL, one full-screen quad at half resolution. */
export function Wallpaper() {
  const { wallpaper } = useOs();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paletteRef = useRef<Palette | null>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) return; // CSS gradient fallback stays visible

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("[wallpaper] shader failed:", gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return; // CSS gradient stays visible
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uTime = u("uTime"), uRes = u("uRes"), uMouse = u("uMouse"), uBase = u("uBase"), uA = u("uA"), uB = u("uB"), uC = u("uC");

    let stored = 0;
    try {
      stored = Number(localStorage.getItem("sm-os-wallpaper") || 0) || 0;
    } catch {
      /* ignore */
    }
    const w0 = WALLPAPERS[stored] ?? WALLPAPERS[0];
    paletteRef.current = { base: hexRgb(w0.base), a: hexRgb(w0.a), b: hexRgb(w0.b), c: hexRgb(w0.c) };

    // Phones: render fewer pixels, the gradient is soft anyway.
    const SCALE = window.matchMedia("(pointer: coarse)").matches ? 0.3 : 0.5;
    const size = () => {
      cv.width = Math.max(1, Math.floor(innerWidth * SCALE));
      cv.height = Math.max(1, Math.floor(innerHeight * SCALE));
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(uRes, cv.width, cv.height);
    };
    size();
    window.addEventListener("resize", size);

    const target = { x: 0.5, y: 0.5 };
    const mouse = { x: 0.5, y: 0.5 };
    const onMove = (e: PointerEvent) => {
      target.x = e.clientX / innerWidth;
      target.y = 1 - e.clientY / innerHeight;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let raf = 0;
    const draw = () => {
      const p = paletteRef.current!;
      mouse.x += (target.x - mouse.x) * 0.03;
      mouse.y += (target.y - mouse.y) * 0.03;
      gl.uniform1f(uTime, (reduce ? 0 : (performance.now() - start) / 1000) + 20);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform3fv(uBase, p.base);
      gl.uniform3fv(uA, p.a);
      gl.uniform3fv(uB, p.b);
      gl.uniform3fv(uC, p.c);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = () => {
      if (!document.hidden) draw();
      raf = requestAnimationFrame(loop);
    };
    const fb = fallbackRef.current;
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      if (fb) fb.style.opacity = "1";
      cv.style.visibility = "hidden";
    };
    cv.addEventListener("webglcontextlost", onLost);
    // Only hide the CSS gradient once a real frame has drawn without GL errors.
    draw();
    if (gl.getError() === gl.NO_ERROR && !gl.isContextLost()) {
      raf = requestAnimationFrame(loop);
      if (fb) fb.style.opacity = "0";
    } else {
      cv.style.visibility = "hidden";
    }

    return () => {
      cancelAnimationFrame(raf);
      cv.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  // Tween palette on wallpaper change.
  useEffect(() => {
    const p = paletteRef.current;
    const w = WALLPAPERS[wallpaper] ?? WALLPAPERS[0];
    if (fallbackRef.current) fallbackRef.current.style.background = cssFallback(wallpaper);
    if (!p) return;
    (["base", "a", "b", "c"] as const).forEach((k) => {
      const to = hexRgb(w[k]);
      const arr = p[k];
      gsap.to(arr, { 0: to[0], 1: to[1], 2: to[2], duration: 1.2, ease: "power2.inOut" });
    });
  }, [wallpaper]);

  return (
    <>
      <div
        ref={fallbackRef}
        aria-hidden
        style={{ position: "fixed", inset: 0, zIndex: 0, background: cssFallback(0), transition: "opacity .6s", pointerEvents: "none" }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", zIndex: 0, display: "block", pointerEvents: "none" }}
      />
    </>
  );
}
