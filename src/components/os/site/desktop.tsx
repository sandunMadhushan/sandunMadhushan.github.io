"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowUpRight, Mail as MailIcon } from "lucide-react";
import type { OsProject } from "@/lib/os-data";
import { LogoMark } from "@/components/os/logo";
import { OS_APPS, WALLPAPERS, pad2 } from "./apps";
import { BrowserBody } from "./browser-window";
import { ProjectCover, SkillBadge, SpamTraps, colomboTime, useCopy, useSendMessage } from "./bits";
import { useOs } from "./os-context";

type WinId = "about" | "projects" | "skills" | "terminal" | "contact" | "project" | "browser";
const WINS: WinId[] = ["about", "projects", "skills", "terminal", "contact", "project", "browser"];
type OpenMap = Record<WinId, boolean>;
type TermLine = { text: string; color: string };

/** Default sizes (design spec); windows are centred when they open. */
const SIZE: Record<WinId, { w: number; h: number }> = {
  about: { w: 500, h: 600 },
  projects: { w: 800, h: 520 },
  skills: { w: 720, h: 540 },
  terminal: { w: 560, h: 340 },
  contact: { w: 880, h: 620 },
  project: { w: 660, h: 620 },
  browser: { w: 940, h: 620 },
};

/** Dock identity of a window ("link-github" for the browser tab currently shown). */
const appOf = (id: WinId, tab = "github") => (id === "project" ? "projects" : id === "browser" ? `link-${tab}` : id);
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isNarrow = () => innerWidth < 860;
const isCoarse = () => window.matchMedia("(pointer: coarse)").matches;

const RESIZERS: { d: string; style: React.CSSProperties }[] = [
  { d: "n", style: { left: 10, right: 10, top: 0, height: 6, cursor: "ns-resize" } },
  { d: "s", style: { left: 10, right: 10, bottom: 0, height: 6, cursor: "ns-resize" } },
  { d: "e", style: { top: 10, bottom: 10, right: 0, width: 6, cursor: "ew-resize" } },
  { d: "w", style: { top: 10, bottom: 10, left: 0, width: 6, cursor: "ew-resize" } },
  { d: "ne", style: { right: 0, top: 0, width: 12, height: 12, cursor: "nesw-resize" } },
  { d: "nw", style: { left: 0, top: 0, width: 12, height: 12, cursor: "nwse-resize" } },
  { d: "se", style: { right: 0, bottom: 0, width: 16, height: 16, cursor: "nwse-resize" } },
  { d: "sw", style: { left: 0, bottom: 0, width: 14, height: 14, cursor: "nesw-resize" } },
];

const MONO: React.CSSProperties = { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" };
const EYEBROW: React.CSSProperties = { ...MONO, fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", color: "#8d8ca3" };

function Win({
  id,
  title,
  fullHref,
  extra,
  dark,
  onFocus,
  onClose,
  onMin,
  onMax,
  onClick,
  children,
}: {
  id: WinId;
  title: React.ReactNode;
  fullHref?: string;
  extra?: React.ReactNode;
  dark?: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMin: () => void;
  onMax: () => void;
  onClick?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
}) {
  const size = SIZE[id];
  return (
    <section
      data-win={id}
      aria-label={typeof title === "string" ? title : undefined}
      onPointerDown={onFocus}
      onClick={onClick}
      style={{
        position: "absolute",
        left: 120,
        top: 62,
        width: size.w,
        height: size.h,
        zIndex: 11,
        display: "flex",
        flexDirection: "column",
        borderRadius: 14,
        background: dark ? "rgba(10,10,18,.88)" : "rgba(20,21,34,.8)",
        backdropFilter: dark ? "blur(20px)" : "blur(30px) saturate(1.5)",
        WebkitBackdropFilter: dark ? "blur(20px)" : "blur(30px) saturate(1.5)",
        border: "1px solid rgba(255,255,255,.1)",
        boxShadow: "0 40px 90px -30px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.07)",
        overflow: "hidden",
      }}
    >
      <div
        data-drag=""
        style={{
          height: dark ? 36 : 40,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 14px",
          background: dark ? "rgba(255,255,255,.03)" : undefined,
          borderBottom: "1px solid rgba(255,255,255,.07)",
          cursor: "grab",
          userSelect: "none",
          touchAction: "none",
        }}
      >
        <button type="button" className="osd-light" data-k="close" onClick={(e) => (e.stopPropagation(), onClose())} aria-label="Close">
          ×
        </button>
        <button type="button" className="osd-light" data-k="min" onClick={(e) => (e.stopPropagation(), onMin())} aria-label="Minimize">
          −
        </button>
        <button type="button" className="osd-light" data-k="max" onClick={(e) => (e.stopPropagation(), onMax())} aria-label="Zoom">
          +
        </button>
        <span
          data-title=""
          style={{
            flex: 1,
            textAlign: "center",
            fontSize: dark ? 12 : 13,
            fontWeight: 500,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            ...(dark ? { ...MONO, opacity: 0.75 } : null),
          }}
        >
          {title}
        </span>
        {fullHref ? (
          <Link href={fullHref} title="Open full page" aria-label="Open full page" className="osd-full">
            <ArrowUpRight size={12} aria-hidden />
          </Link>
        ) : null}
        {extra}
      </div>
      {children}
      {RESIZERS.map((r) => (
        <span key={r.d} data-resize={r.d} aria-hidden style={{ position: "absolute", zIndex: 5, touchAction: "none", ...r.style }} />
      ))}
    </section>
  );
}

export function OsDesktop() {
  const { data, shell, booting, memo, setDesktop, setWallpaper } = useOs();
  const projects = data.projects;

  const [open, setOpen] = useState<OpenMap>(() => (memo.current.open as OpenMap | null) ?? { about: true, projects: false, skills: false, terminal: false, contact: false, project: false, browser: false });
  const [focused, setFocused] = useState<WinId>((memo.current.focused as WinId | null) ?? "about");
  const [viewerSlug, setViewerSlug] = useState<string>(memo.current.viewerSlug ?? data.featuredSlug ?? projects[0]?.slug ?? "");
  const [projFilter, setProjFilter] = useState("All");
  const [projSel, setProjSel] = useState<string>(projects[0]?.slug ?? "");
  const [skillCat, setSkillCat] = useState(0);
  const [browserTab, setBrowserTab] = useState<string>(data.socials.find((s) => s.platform === "github")?.platform ?? data.socials[0]?.platform ?? "");
  const browserTabRef = useRef(browserTab);
  browserTabRef.current = browserTab;
  const [skillView, setSkillView] = useState<"grid" | "json">("grid");
  const [term, setTerm] = useState<TermLine[]>([]);
  const [termInput, setTermInput] = useState("");
  const [selIcon, setSelIcon] = useState(-1);
  const [lkTime, setLkTime] = useState("");
  const [, force] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<HTMLDivElement>(null);
  const widgetsRef = useRef<HTMLDivElement>(null);
  const bigClockRef = useRef<HTMLDivElement>(null);
  const termScrollRef = useRef<HTMLDivElement>(null);
  const termInputRef = useRef<HTMLInputElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const bootRef = useRef<HTMLDivElement>(null);
  const bootBarRef = useRef<HTMLDivElement>(null);
  const bootMsgRef = useRef<HTMLSpanElement>(null);
  const mailFormRef = useRef<HTMLFormElement>(null);

  const z = useRef(20);
  const minimized = useRef<Partial<Record<WinId, boolean>>>({});
  const prevOpen = useRef<Partial<Record<WinId, boolean>>>({});
  const hist = useRef<string[]>([]);
  const histI = useRef(-1);
  const typeT = useRef<number[]>([]);
  const revealed = useRef(false);
  const focusedRef = useRef<WinId>("about");
  const openRef = useRef(open);
  openRef.current = open;

  const mail = useSendMessage();
  const { copied, copy } = useCopy();

  const win = useCallback((id: WinId) => rootRef.current?.querySelector<HTMLElement>(`[data-win="${id}"]`) ?? null, []);
  const dockPoint = useCallback(
    (id: WinId) => shell.current?.dockPoint(appOf(id, browserTabRef.current)) ?? { x: innerWidth / 2, y: innerHeight - 30 },
    [shell],
  );

  /* ---------------- window manager ---------------- */
  const focusWin = useCallback(
    (id: WinId) => {
      const el = win(id);
      if (el) el.style.zIndex = String(++z.current);
      rootRef.current?.querySelectorAll<HTMLElement>("[data-win]").forEach((w) => {
        const t = w.querySelector<HTMLElement>("[data-title]");
        if (t) t.style.opacity = w.dataset.win === id ? "1" : ".45";
      });
      focusedRef.current = id;
      setFocused(id);
    },
    [win],
  );

  const center = useCallback((w: HTMLElement) => {
    if (isNarrow()) {
      Object.assign(w.style, { left: "8px", top: "40px", width: "calc(100vw - 16px)", height: "calc(100vh - 130px)" });
      return;
    }
    const id = w.dataset.win as WinId;
    const W = Math.min(SIZE[id].w, innerWidth - 40);
    const H = Math.min(SIZE[id].h, innerHeight - 140);
    Object.assign(w.style, {
      width: `${W}px`,
      height: `${H}px`,
      left: `${Math.round((innerWidth - W) / 2)}px`,
      top: `${Math.round(32 + (innerHeight - 32 - 92 - H) / 2)}px`,
    });
  }, []);

  const minimize = useCallback(
    (id: WinId) => {
      const el = win(id);
      if (!el) return;
      minimized.current[id] = true;
      if (reduced()) {
        el.style.visibility = "hidden";
      } else {
        const b = el.getBoundingClientRect();
        const p = dockPoint(id);
        const dx = p.x - (b.left + b.width / 2);
        const dy = p.y - (b.top + b.height);
        gsap
          .timeline({ onComplete: () => void (el.style.visibility = "hidden") })
          .set(el, { transformOrigin: "50% 100%" })
          .to(el, { scaleY: 0.55, scaleX: 0.7, skewX: dx > 0 ? -10 : 10, x: dx * 0.3, y: dy * 0.4, duration: 0.28, ease: "power2.in" })
          .to(el, { x: dx, y: dy, scaleX: 0.05, scaleY: 0.04, skewX: 0, opacity: 0, duration: 0.32, ease: "power3.in" });
      }
      force((n) => n + 1);
    },
    [win, dockPoint],
  );

  const restore = useCallback(
    (id: WinId) => {
      const el = win(id);
      if (!el) return;
      delete minimized.current[id];
      el.style.visibility = "visible";
      gsap.to(el, { x: 0, y: 0, scaleX: 1, scaleY: 1, skewX: 0, opacity: 1, duration: reduced() ? 0 : 0.6, ease: "expo.out" });
      focusWin(id);
      force((n) => n + 1);
    },
    [win, focusWin],
  );

  const nudge = useCallback(
    (id: WinId) => {
      const el = win(id);
      if (el && !reduced()) gsap.fromTo(el, { scale: 1 }, { scale: 1.015, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.out" });
    },
    [win],
  );

  const maximize = useCallback(
    (id: WinId) => {
      const el = win(id) as (HTMLElement & { _max?: { l: number; t: number; w: number; h: number } | null }) | null;
      if (!el || minimized.current[id] || isNarrow()) return;
      const dur = reduced() ? 0 : 0.55;
      if (el._max) {
        const p = el._max;
        el._max = null;
        gsap.to(el, { left: p.l, top: p.t, width: p.w, height: p.h, borderRadius: 14, duration: dur, ease: "expo.inOut" });
      } else {
        el._max = { l: el.offsetLeft, t: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
        gsap.to(el, { left: 6, top: 38, width: innerWidth - 12, height: innerHeight - 38 - 100, borderRadius: 12, duration: dur, ease: "expo.inOut" });
      }
      focusWin(id);
    },
    [win, focusWin],
  );

  const closeWin = useCallback(
    (id: WinId) => {
      const el = win(id);
      const done = () => {
        delete minimized.current[id];
        setOpen((o) => ({ ...o, [id]: false }));
      };
      if (el && !reduced()) gsap.to(el, { scale: 0.92, opacity: 0, duration: 0.2, ease: "power2.in", onComplete: done });
      else done();
    },
    [win],
  );

  const openProject = useCallback(
    (slug: string) => {
      const was = openRef.current.project;
      setViewerSlug(slug);
      setOpen((o) => ({ ...o, project: true }));
      setFocused("project");
      if (was) {
        if (minimized.current.project) restore("project");
        else {
          focusWin("project");
          const b = rootRef.current?.querySelector("[data-viewer-body]");
          if (b && !reduced()) gsap.fromTo(b, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: "expo.out" });
        }
      }
    },
    [restore, focusWin],
  );

  const openApp = useCallback(
    (raw: string, toggle = false) => {
      if (raw === "home") {
        WINS.forEach((w) => {
          if (openRef.current[w] && !minimized.current[w]) minimize(w);
        });
        return;
      }
      if (raw.startsWith("project:")) {
        openProject(raw.slice(8));
        return;
      }
      if (raw.startsWith("browser:")) {
        const tab = raw.slice(8);
        const same = browserTabRef.current === tab;
        setBrowserTab(tab);
        if (openRef.current.browser) {
          if (minimized.current.browser) restore("browser");
          else if (toggle && same && focusedRef.current === "browser") minimize("browser");
          else {
            focusWin("browser");
            nudge("browser");
          }
          return;
        }
        browserTabRef.current = tab;
        shell.current?.bounce(`link-${tab}`, 1);
        setOpen((o) => ({ ...o, browser: true }));
        setFocused("browser");
        return;
      }
      const id = raw as WinId;
      if (!WINS.includes(id)) return;
      if (openRef.current[id]) {
        if (minimized.current[id]) restore(id);
        else if (toggle && focusedRef.current === id) minimize(id);
        else {
          focusWin(id);
          nudge(id);
        }
        return;
      }
      shell.current?.bounce(appOf(id, browserTabRef.current), 1);
      setOpen((o) => ({ ...o, [id]: true }));
      setFocused(id);
    },
    [minimize, restore, focusWin, nudge, shell, openProject],
  );

  useEffect(() => {
    memo.current.open = open;
    memo.current.focused = focused;
    memo.current.viewerSlug = viewerSlug;
  }, [memo, open, focused, viewerSlug]);

  // Publish the bridge so the shell's dock / Go menu / Spotlight drive these windows.
  const openApps = useMemo(() => WINS.filter((w) => open[w]).map((w) => appOf(w, browserTab)), [open, browserTab]);
  const activeApp = appOf(focused, browserTab);
  useEffect(() => {
    setDesktop({ open: openApp, openApps, active: activeApp });
  }, [setDesktop, openApp, openApps, activeApp]);
  useEffect(() => () => setDesktop(null), [setDesktop]);

  /* ---------------- terminal ---------------- */
  const bootTerminal = useCallback(() => {
    typeT.current.forEach(clearTimeout);
    typeT.current = [];
    const lines: TermLine[] = [
      { text: `Last login: today on ttys001 — ${data.profile.location.split(",")[0]}, LK`, color: "#8d8ca3" },
      { text: "$ whoami", color: "#3ddc84" },
      { text: `${data.profile.name} — ${data.profile.role}`, color: "#ecebf3" },
      { text: "Type 'help' to see what this terminal can do.", color: "#a9a8bd" },
    ];
    lines.forEach((l, i) => typeT.current.push(window.setTimeout(() => setTerm((t) => t.concat([l])), 700 + i * 380)));
  }, [data.profile]);

  const exec = useCallback(
    (raw: string) => {
      const cmd = raw.trim();
      const [c = "", ...args] = cmd.split(/\s+/);
      const a = args.join(" ").toLowerCase();
      const echo: TermLine = { text: `sandun@os ~ $ ${cmd}`, color: "#3ddc84" };
      const txt = (t: string): TermLine => ({ text: t, color: "#cfcee0" });
      const dim = (t: string): TermLine => ({ text: t, color: "#a9a8bd" });
      const acc = (t: string): TermLine => ({ text: t, color: "#b9beff" });
      if (!cmd) return setTerm((t) => t.concat([echo]));
      hist.current.unshift(cmd);
      histI.current = -1;
      if (c === "clear") return setTerm([]);
      const P = data.profile;
      const R: Record<string, () => TermLine[]> = {
        help: () => [
          acc("Available commands:"),
          ...[
            "  whoami        who is this",
            "  about         short bio",
            "  ls            list apps",
            "  projects      list projects",
            "  open <name>   open an app or project (e.g. open pairdesk)",
            "  skills        tech stack by layer",
            "  contact       email & phone",
            "  socials       where to find me",
            "  wallpaper     indigo | ember | glacier",
            "  date · clear · sudo hire-me",
          ].map(txt),
        ],
        whoami: () => [txt(`${P.name} — ${P.role}`), dim(`${P.location}${P.openToWork ? " · open to internships" : ""}`)],
        about: () => [txt(P.tagline), dim(P.homeAbout)],
        ls: () => [txt("About.app   Projects/   skills.json   Terminal   Contact")],
        projects: () => projects.map((p, i) => txt(`${pad2(i + 1)}  ${p.slug.padEnd(28)}${p.categories.join(" · ")}`)),
        skills: () => data.skills.map((s) => txt(`${s.title.padEnd(24)}${s.items.map((x) => x.name).join(", ")}`)),
        contact: () => [txt(`email  ${P.email}`), txt(`phone  ${P.phone}`), dim("Or run 'open contact' to write a message here.")],
        socials: () => data.socials.map((s) => txt(`${s.label.padEnd(10)}${s.url}`)),
        date: () => [txt(`${new Date().toLocaleString("en-GB", { timeZone: "Asia/Colombo" })} (Matale)`)],
        sudo: () => {
          if (a !== "hire-me") return [dim('sudo: try "sudo hire-me"')];
          window.setTimeout(() => openApp("contact"), 500);
          return [acc("[sudo] permission granted ✓"), txt("Opening Contact…")];
        },
        wallpaper: () => {
          const i = WALLPAPERS.findIndex((w) => w.id === a);
          if (i < 0) return [dim("usage: wallpaper indigo | ember | glacier")];
          setWallpaper(i);
          return [txt(`Wallpaper set to ${a}.`)];
        },
        open: () => {
          const appMap: Record<string, string> = { about: "about", projects: "projects", skills: "skills", mail: "contact", contact: "contact", terminal: "terminal" };
          if (appMap[a]) {
            openApp(appMap[a]);
            return [txt(`Opening ${a}…`)];
          }
          const p = a ? projects.find((x) => x.slug === a || x.slug.startsWith(a) || x.title.toLowerCase().startsWith(a)) : undefined;
          if (p) {
            openProject(p.slug);
            return [txt(`Launching ${p.title}…`)];
          }
          return [dim(`open: no app or project named "${a}". Try "projects".`)];
        },
      };
      const fn = R[c.toLowerCase()];
      setTerm((t) => t.concat([echo], fn ? fn() : [{ text: `zsh: command not found: ${c} — type 'help'`, color: "#ff8a7a" }]));
    },
    [data, projects, openApp, openProject, setWallpaper],
  );

  const onTermKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp" && hist.current.length) {
      e.preventDefault();
      histI.current = Math.min(hist.current.length - 1, histI.current + 1);
      setTermInput(hist.current[histI.current]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      histI.current = Math.max(-1, histI.current - 1);
      setTermInput(histI.current < 0 ? "" : hist.current[histI.current]);
    } else if (e.key === "Tab") {
      e.preventDefault();
      const cmds = ["help", "whoami", "about", "ls", "projects", "open ", "skills", "contact", "socials", "wallpaper ", "date", "clear", "sudo hire-me"];
      const m = cmds.find((x) => x.startsWith(termInput));
      if (m) setTermInput(m);
    }
  };

  /* ---------------- boot, drag/resize, layout ---------------- */
  useLayoutEffect(() => {
    // Boot screen once per browser session (and never with reduced motion).
    let first = false;
    try {
      first = !sessionStorage.getItem("sm-os-booted") && !reduced();
      sessionStorage.setItem("sm-os-booted", "1");
    } catch {
      first = false;
    }
    booting.current = first;
    if (first && bootRef.current) bootRef.current.style.display = "flex";
    // Menu bar and dock stay hidden (see os.css) until the boot screen finishes.
    if (first) document.documentElement.dataset.osBooting = "1";
    else delete document.documentElement.dataset.osBooting;
    return () => {
      delete document.documentElement.dataset.osBooting;
    };
  }, [booting]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    type Act = { el: HTMLElement & { _max?: unknown }; mode: "drag" | "resize"; dir: string; sx: number; sy: number; l: number; t: number; w: number; h: number; handle?: HTMLElement };
    let act: Act | null = null;

    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      const rs = target.closest<HTMLElement>("[data-resize]");
      const dr = target.closest<HTMLElement>("[data-drag]");
      if (!rs && (!dr || target.closest("button,a,input"))) return;
      const el = target.closest<HTMLElement>("[data-win]") as Act["el"] | null;
      if (!el || isNarrow()) return;
      e.preventDefault();
      focusWin(el.dataset.win as WinId);
      el._max = null;
      act = {
        el,
        mode: rs ? "resize" : "drag",
        dir: rs?.dataset.resize ?? "",
        sx: e.clientX,
        sy: e.clientY,
        l: el.offsetLeft,
        t: el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight,
        handle: dr ?? undefined,
      };
      if (rs) document.body.style.cursor = getComputedStyle(rs).cursor;
      else if (dr) {
        dr.style.cursor = "grabbing";
        if (!reduced()) gsap.to(el, { scale: 1.006, duration: 0.2 });
      }
    };
    const onMove = (e: PointerEvent) => {
      const a = act;
      if (!a) return;
      const dx = e.clientX - a.sx;
      const dy = e.clientY - a.sy;
      if (a.mode === "drag") {
        a.el.style.left = `${Math.max(-a.w + 120, Math.min(innerWidth - 120, a.l + dx))}px`;
        a.el.style.top = `${Math.max(34, Math.min(innerHeight - 80, a.t + dy))}px`;
        return;
      }
      const d = a.dir;
      const MW = 360;
      const MH = 240;
      if (d.includes("e")) a.el.style.width = `${Math.min(innerWidth - a.l - 4, Math.max(MW, a.w + dx))}px`;
      if (d.includes("s")) a.el.style.height = `${Math.min(innerHeight - a.t - 4, Math.max(MH, a.h + dy))}px`;
      if (d.includes("w")) {
        const w = Math.max(MW, a.w - dx);
        a.el.style.width = `${w}px`;
        a.el.style.left = `${a.l + a.w - w}px`;
      }
      if (d.includes("n")) {
        const hh = Math.max(MH, a.h - dy);
        const t = Math.max(34, a.t + a.h - hh);
        a.el.style.top = `${t}px`;
        a.el.style.height = `${a.t + a.h - t}px`;
      }
    };
    const onUp = () => {
      const a = act;
      if (!a) return;
      document.body.style.cursor = "";
      if (a.mode === "drag") {
        if (a.handle) a.handle.style.cursor = "grab";
        if (!reduced()) gsap.to(a.el, { scale: 1, duration: 0.3 });
      }
      act = null;
    };
    const onDbl = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const d = t.closest("[data-drag]");
      if (!d || t.closest("button,a,input")) return;
      const w = d.closest<HTMLElement>("[data-win]");
      if (w) maximize(w.dataset.win as WinId);
    };
    const layout = () => {
      const n = isNarrow();
      if (iconsRef.current)
        Object.assign(
          iconsRef.current.style,
          n
            ? { left: "0", right: "0", top: "40px", flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: "4px" }
            : { left: "16px", right: "auto", top: "50px", flexDirection: "column", flexWrap: "nowrap", justifyContent: "flex-start", gap: "14px" },
        );
      if (widgetsRef.current) widgetsRef.current.style.display = innerWidth < 1180 ? "none" : "flex";
      root.querySelectorAll<HTMLElement>("[data-win]").forEach((w) => {
        if (isNarrow()) center(w);
        else if (w.offsetLeft + 120 > innerWidth) w.style.left = `${Math.max(110, innerWidth - w.offsetWidth - 20)}px`;
      });
    };

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("dblclick", onDbl);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("resize", layout);
    layout();
    return () => {
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("dblclick", onDbl);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", layout);
    };
  }, [center, focusWin, maximize]);

  const countUp = useCallback((scope: Element) => {
    scope.querySelectorAll<HTMLElement & { _done?: boolean }>("[data-count]").forEach((el) => {
      if (el._done) return;
      el._done = true;
      const n = Number(el.dataset.count) || 0;
      const suf = el.dataset.suffix ?? "";
      if (reduced()) return;
      const o = { v: 0 };
      gsap.to(o, { v: n, duration: 1.4, delay: 0.6, ease: "power2.out", onUpdate: () => void (el.textContent = `${Math.round(o.v)}${suf}`) });
    });
  }, []);

  // Initial reveal: boot screen (first visit) → icons, widgets, windows.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || revealed.current) return;
    revealed.current = true;

    // Deep links: /?open=projects, /?open=project:pairdesk
    let want: string | null = null;
    try {
      want = new URLSearchParams(location.search).get("open");
    } catch {
      /* ignore */
    }

    const wins = Array.from(root.querySelectorAll<HTMLElement>("[data-win]"));
    wins.forEach((w) => {
      prevOpen.current[w.dataset.win as WinId] = true;
      center(w);
    });

    const seen = memo.current.revealed;
    const animate = booting.current && !seen; // boot screen only plays on the first visit of a session
    memo.current.revealed = true;
    const reveal = () => {
      booting.current = false;
      delete document.documentElement.dataset.osBooting;
      if (animate && !reduced()) {
        shell.current?.intro();
        gsap.fromTo(root.querySelectorAll("[data-icon]"), { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: 0.7, ease: "expo.out", stagger: 0.05, delay: 0.3 });
        gsap.fromTo(root.querySelectorAll("[data-widget]"), { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 0.8, ease: "expo.out", stagger: 0.08, delay: 0.4 });
        gsap.fromTo(wins, { opacity: 0, y: 40, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 1, ease: "expo.out", stagger: 0.1, delay: 0.5, clearProps: "transform" });
      }
      if (animate) countUp(root);
      focusWin((memo.current.focused as WinId | null) ?? "about");
      if (want) window.setTimeout(() => openApp(want!), animate && !reduced() ? 650 : 0);
    };

    const boot = bootRef.current;
    if (!booting.current || !boot) {
      if (boot) boot.style.display = "none";
      reveal();
      return;
    }
    gsap.set(root.querySelectorAll("[data-icon],[data-widget]"), { opacity: 0 });
    gsap.set(wins, { opacity: 0 });
    const msgs = ["Loading kernel…", "Mounting ~/projects…", "Indexing skills.json…", "Starting window server…"];
    const o = { v: 0 };
    gsap
      .timeline()
      .from(boot.querySelector("[data-boot-logo]"), { scale: 0.6, opacity: 0, duration: 0.7, ease: "back.out(1.6)" })
      .from(boot.querySelectorAll("[data-boot-name],[data-boot-track]"), { opacity: 0, y: 12, duration: 0.5, ease: "power3.out", stagger: 0.08 }, "-=0.35")
      .to(o, {
        v: 1,
        duration: 1.5,
        ease: "power2.inOut",
        onUpdate: () => {
          if (bootBarRef.current) bootBarRef.current.style.transform = `scaleX(${o.v})`;
          if (bootMsgRef.current) bootMsgRef.current.textContent = msgs[Math.min(msgs.length - 1, Math.floor(o.v * msgs.length))];
        },
      })
      .to(boot.querySelector("[data-boot-logo]"), { scale: 1.25, opacity: 0, duration: 0.5, ease: "power2.in" }, "+=0.1")
      .to(boot, { opacity: 0, duration: 0.6, ease: "power2.out", onStart: reveal, onComplete: () => void (boot.style.display = "none") }, "-=0.25");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount
  }, []);

  // Windows that just opened: centre, genie out of the dock icon.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !revealed.current) return;
    WINS.forEach((id) => {
      if (open[id] && !prevOpen.current[id]) {
        const el = win(id) as (HTMLElement & { _max?: unknown }) | null;
        if (el) {
          el._max = null;
          center(el);
          el.style.zIndex = String(++z.current);
          if (!reduced()) {
            const b = el.getBoundingClientRect();
            const p = dockPoint(id);
            gsap.fromTo(
              el,
              { opacity: 0, scale: 0.2, x: p.x - (b.left + b.width / 2), y: p.y - (b.top + b.height / 2) },
              { opacity: 1, scale: 1, x: 0, y: 0, duration: 0.7, ease: "expo.out", clearProps: "transform" },
            );
          }
          countUp(el);
          focusWin(id);
        }
        if (id === "terminal") {
          if (term.length === 0) bootTerminal();
          window.setTimeout(() => termInputRef.current?.focus({ preventScroll: true }), 350);
        }
      }
      prevOpen.current[id] = open[id];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (termScrollRef.current) termScrollRef.current.scrollTop = 1e6;
  }, [term]);

  useEffect(() => {
    const root = rootRef.current;
    const items = root?.querySelectorAll("[data-skill]");
    if (!root || !items?.length || reduced()) return;
    gsap.fromTo(items, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", stagger: 0.03 });
  }, [skillCat, skillView]);

  useEffect(() => {
    const tick = () => {
      const t = colomboTime();
      if (bigClockRef.current) bigClockRef.current.textContent = t || "--:--";
      setLkTime(t);
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 10_000);
    const timers = typeT.current;
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
      timers.forEach(clearTimeout);
    };
  }, []);

  /* ---------------- mail ---------------- */
  async function sendMail(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (mail.state === "sending") return;
    const ok = await mail.send(form);
    if (!ok) return;
    const el = win("contact");
    const finish = () => {
      form.reset();
      mail.reset();
      setOpen((o) => ({ ...o, contact: false }));
      const t = toastRef.current;
      if (!t) return;
      t.style.display = "flex";
      gsap.fromTo(t, { x: 360, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "expo.out" });
      gsap.to(t, { x: 360, opacity: 0, duration: 0.5, delay: 4, ease: "power2.in", onComplete: () => void (t.style.display = "none") });
    };
    if (el && !reduced()) gsap.to(el, { y: -innerHeight, scale: 0.7, opacity: 0, rotate: -4, duration: 0.7, ease: "power3.in", onComplete: finish });
    else finish();
  }

  /* ---------------- derived view data ---------------- */
  const filtered = projFilter === "All" ? projects : projects.filter((p) => p.categories.includes(projFilter));
  const sel: OsProject | undefined = projects.find((p) => p.slug === projSel) ?? projects[0];
  const vi = Math.max(0, projects.findIndex((p) => p.slug === viewerSlug));
  const v: OsProject | undefined = projects[vi];
  const featured = projects.find((p) => p.slug === data.featuredSlug);
  const cat = data.skills[skillCat] ?? data.skills[0];
  const appById = Object.fromEntries(OS_APPS.map((a) => [a.id, a]));
  const iconDefs: [WinId, string][] = [
    ["about", "About.app"],
    ["projects", "Projects"],
    ["skills", "skills.json"],
    ["terminal", "Terminal"],
    ["contact", "Contact"],
  ];
  const handlers = (id: WinId) => ({
    onFocus: () => focusWin(id),
    onClose: () => closeWin(id),
    onMin: () => minimize(id),
    onMax: () => maximize(id),
  });

  const jsonLines = useMemo(() => {
    const K = "#b9beff", S = "#7ff0b0", P = "#8d8ca3";
    const out: { t: string; c: string }[][] = [];
    out.push([{ t: "{", c: P }]);
    out.push([{ t: '  "layer": ', c: K }, { t: `"${cat?.title ?? ""}"`, c: S }, { t: ",", c: P }]);
    out.push([{ t: '  "items": [', c: K }]);
    (cat?.items ?? []).forEach((it, i, arr) =>
      out.push([
        { t: "    { ", c: P },
        { t: '"name": ', c: K },
        { t: `"${it.name}"`, c: S },
        { t: ", ", c: P },
        { t: '"note": ', c: K },
        { t: `"${it.d}"`, c: "#f0d28a" },
        { t: ` }${i < arr.length - 1 ? "," : ""}`, c: P },
      ]),
    );
    out.push([{ t: "  ]", c: K }]);
    out.push([{ t: "}", c: P }]);
    return out;
  }, [cat]);

  const P = data.profile;

  return (
    <div ref={rootRef} className="osd-root" style={{ position: "fixed", inset: 0, overflow: "hidden", color: "#ecebf3", zIndex: 1 }}>
      <h1 className="sr-only">
        {P.name} — {P.role}
      </h1>

      {/* desktop icons */}
      <div ref={iconsRef} style={{ position: "absolute", left: 16, top: 50, zIndex: 2, display: "flex", flexDirection: "column", gap: 14 }}>
        {iconDefs.map(([id, file], i) => {
          const app = appById[appOf(id)];
          const I = app.icon;
          return (
            <button
              key={id}
              type="button"
              data-icon=""
              onClick={() => (isCoarse() || isNarrow() ? openApp(id) : setSelIcon(i))}
              onDoubleClick={() => openApp(id)}
              onKeyDown={(e) => e.key === "Enter" && openApp(id)}
              aria-label={`Open ${file}`}
              style={{
                width: 86,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 7,
                padding: "8px 4px",
                border: 0,
                borderRadius: 10,
                cursor: "pointer",
                color: "#ecebf3",
                background: selIcon === i ? "rgba(139,147,255,.25)" : "transparent",
              }}
            >
              <span
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  display: "grid",
                  placeItems: "center",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,.35), inset 0 -1px 0 rgba(0,0,0,.2), 0 12px 26px -10px rgba(0,0,0,.75)",
                  background: app.grad,
                }}
              >
                <I size={28} color="#fff" strokeWidth={2} aria-hidden />
              </span>
              <span style={{ fontSize: 12, fontWeight: 500, textShadow: "0 1px 3px rgba(0,0,0,.6)" }}>{file}</span>
            </button>
          );
        })}
      </div>

      {/* widgets */}
      <div ref={widgetsRef} style={{ position: "absolute", right: 20, top: 48, zIndex: 2, width: 260, display: "flex", flexDirection: "column", gap: 12 }}>
        <div data-widget="" className="osd-widget" style={{ padding: 18 }}>
          <span style={{ ...EYEBROW, color: "#a9a8bd" }}>{P.location}</span>
          <div
            ref={bigClockRef}
            suppressHydrationWarning
            style={{ marginTop: 6, fontSize: 54, fontWeight: 300, letterSpacing: "-0.04em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}
          >
            --:--
          </div>
          <div style={{ marginTop: 6, fontSize: 13, color: "#a9a8bd" }}>GMT+5:30 · 7.4675° N, 80.6234° E</div>
        </div>
        {featured ? (
          <button
            type="button"
            data-widget=""
            onClick={() => openProject(featured.slug)}
            className="osd-widget"
            style={{ textAlign: "left", padding: 16, color: "#ecebf3", cursor: "pointer", display: "flex", flexDirection: "column", gap: 10 }}
          >
            <span style={{ ...EYEBROW, display: "flex", justifyContent: "space-between", color: "#f0b44c" }}>
              <span>Featured</span>
              <span>{pad2(Math.max(1, projects.findIndex((p) => p.slug === featured.slug) + 1))}</span>
            </span>
            <ProjectCover src={featured.cover} title={featured.title} categories={featured.categories} ratio="16/9" initialsSize={34} />
            <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em" }}>{featured.title}</span>
            <span style={{ fontSize: 13, lineHeight: 1.45, color: "#a9a8bd", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {featured.description}
            </span>
          </button>
        ) : null}
      </div>

      {/* ============ ABOUT ============ */}
      {open.about ? (
        <Win id="about" title="About.app" fullHref="/about" {...handlers("about")}>
          <div style={{ flex: 1, overflow: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- portrait may be a remote URL */}
              <img
                src={P.portrait}
                alt={P.name}
                width={92}
                height={92}
                style={{ width: 92, height: 92, borderRadius: 24, objectFit: "cover", objectPosition: "center 18%", border: "1px solid rgba(255,255,255,.14)", flexShrink: 0 }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <h2 style={{ margin: 0, fontSize: 26, fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.05 }}>{P.name}</h2>
                <span style={{ fontSize: 14, color: "#a9a8bd" }}>{P.role}</span>
                {P.openToWork ? (
                  <span
                    style={{
                      ...MONO,
                      alignSelf: "flex-start",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: "rgba(61,220,132,.12)",
                      color: "#7ff0b0",
                      fontSize: 11,
                    }}
                  >
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#3ddc84" }} />
                    Open to internships
                  </span>
                ) : null}
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "#cfcee0", textWrap: "pretty" }}>{P.tagline}</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
              {data.stats.map((s) => (
                <div
                  key={s.label}
                  style={{ padding: 14, borderRadius: 12, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.06)", display: "flex", flexDirection: "column", gap: 4 }}
                >
                  <span data-count={s.n} data-suffix={s.suffix} style={{ fontSize: 28, fontWeight: 600, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>
                    {s.n ? `${s.n}${s.suffix}` : s.raw}
                  </span>
                  <span style={{ fontSize: 12, color: "#a9a8bd", lineHeight: 1.3 }}>{s.label}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ ...EYEBROW, marginBottom: 6 }}>Journey</span>
              {data.timeline.map((e) => (
                <div key={e.title} style={{ display: "grid", gridTemplateColumns: "104px minmax(0,1fr)", gap: 12, padding: "10px 0", borderTop: "1px solid rgba(255,255,255,.06)" }}>
                  <span style={{ ...MONO, fontSize: 11.5, color: "#8b93ff" }}>{e.period}</span>
                  <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{e.title}</span>
                    <span style={{ fontSize: 13, lineHeight: 1.5, color: "#a9a8bd" }}>{e.body}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Link href="/about" className="osd-btn" style={{ background: "#5b63e6", color: "#fff" }}>
                Read full story ↗
              </Link>
              <button type="button" onClick={() => openApp("contact")} className="osd-btn" style={{ background: "rgba(255,255,255,.08)" }}>
                Send a message
              </button>
            </div>
          </div>
        </Win>
      ) : null}

      {/* ============ PROJECTS ============ */}
      {open.projects ? (
        <Win id="projects" title={`~/projects — ${projects.length} items`} fullHref="/projects" {...handlers("projects")}>
          <div className="osd-projects" style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "150px minmax(0,1fr) 250px" }}>
            <div style={{ padding: "14px 10px", borderRight: "1px solid rgba(255,255,255,.06)", display: "flex", flexDirection: "column", gap: 2, overflow: "auto", background: "rgba(255,255,255,.02)" }}>
              <span style={{ ...EYEBROW, fontSize: 10.5, padding: "4px 8px 8px" }}>Filter</span>
              {data.filters.map((f) => {
                const on = projFilter === f;
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setProjFilter(f)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "7px 9px",
                      border: 0,
                      borderRadius: 7,
                      fontSize: 13,
                      textAlign: "left",
                      cursor: "pointer",
                      background: on ? "rgba(240,180,76,.18)" : "transparent",
                      color: on ? "#f7cf86" : "#ecebf3",
                    }}
                  >
                    <span>{f}</span>
                    <span style={{ ...MONO, opacity: 0.55, fontSize: 11 }}>
                      {f === "All" ? projects.length : projects.filter((p) => p.categories.includes(f)).length}
                    </span>
                  </button>
                );
              })}
            </div>
            <div style={{ padding: 16, overflow: "auto", display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10, alignContent: "start" }}>
              {filtered.map((p) => {
                const on = p.slug === sel?.slug;
                return (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => (isCoarse() || isNarrow() ? openProject(p.slug) : setProjSel(p.slug))}
                    onDoubleClick={() => openProject(p.slug)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                      padding: 8,
                      borderRadius: 12,
                      textAlign: "left",
                      cursor: "pointer",
                      color: "#ecebf3",
                      border: `1px solid ${on ? "rgba(240,180,76,.5)" : "rgba(255,255,255,.06)"}`,
                      background: on ? "rgba(240,180,76,.14)" : "rgba(255,255,255,.03)",
                    }}
                  >
                    <ProjectCover src={p.cover} title={p.title} categories={p.categories} ratio="4/3" radius={8} initialsSize={22}>
                      <span style={{ ...MONO, position: "absolute", top: 6, left: 8, fontSize: 10, color: "#ecebf3", textShadow: "0 1px 3px rgba(0,0,0,.8)" }}>
                        {pad2(projects.indexOf(p) + 1)}
                      </span>
                    </ProjectCover>
                    <span style={{ fontSize: 12.5, fontWeight: 500, lineHeight: 1.3 }}>{p.title}</span>
                  </button>
                );
              })}
            </div>
            {sel ? (
              <div className="osd-proj-detail" style={{ padding: 16, borderLeft: "1px solid rgba(255,255,255,.06)", overflow: "auto", display: "flex", flexDirection: "column", gap: 12, background: "rgba(255,255,255,.02)" }}>
                <ProjectCover src={sel.cover} title={sel.title} categories={sel.categories} ratio="16/10" radius={10} initialsSize={30} />
                <span style={{ ...MONO, fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: "#f0b44c" }}>{sel.categories.join(" · ")}</span>
                <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.015em", lineHeight: 1.2 }}>{sel.title}</span>
                <span style={{ fontSize: 13, lineHeight: 1.5, color: "#a9a8bd" }}>{sel.description}</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {sel.tech.map((t) => (
                    <span key={t} className="osd-chip" style={{ fontSize: 10.5, padding: "3px 8px", borderRadius: 6 }}>
                      {t}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => openProject(sel.slug)}
                  style={{ marginTop: "auto", padding: 10, border: 0, borderRadius: 9, background: "#f0b44c", color: "#231703", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                >
                  Open case study
                </button>
              </div>
            ) : null}
          </div>
        </Win>
      ) : null}

      {/* ============ TERMINAL ============ */}
      {open.terminal ? (
        <Win
          id="terminal"
          title="sandun@os — zsh"
          dark
          {...handlers("terminal")}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("button,a")) return;
            if (!window.getSelection()?.toString()) termInputRef.current?.focus();
          }}
        >
          <div ref={termScrollRef} style={{ ...MONO, flex: 1, overflow: "auto", padding: "12px 16px", fontSize: 12.5, lineHeight: 1.7 }}>
            {term.map((l, i) => (
              <div key={i} style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", color: l.color }}>
                {l.text}
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const v = termInput;
                setTermInput("");
                exec(v);
              }}
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <span style={{ whiteSpace: "nowrap" }}>
                <span style={{ color: "#3ddc84" }}>sandun@os</span> <span style={{ color: "#8b93ff" }}>~</span> $
              </span>
              <input
                ref={termInputRef}
                value={termInput}
                onChange={(e) => setTermInput(e.target.value)}
                onKeyDown={onTermKey}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                aria-label="Terminal input"
                style={{ ...MONO, flex: 1, minWidth: 0, border: 0, outline: "none", background: "transparent", color: "#ecebf3", fontSize: 12.5, caretColor: "#3ddc84" }}
              />
            </form>
          </div>
        </Win>
      ) : null}

      {/* ============ SKILLS ============ */}
      {open.skills && cat ? (
        <Win
          id="skills"
          title={`skills.json — ${data.skillCount} entries`}
          fullHref="/skills"
          {...handlers("skills")}
          extra={
            <div style={{ display: "flex", padding: 3, borderRadius: 8, background: "rgba(255,255,255,.06)" }}>
              {(
                [
                  ["grid", "Grid"],
                  ["json", "JSON"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={skillView === k}
                  onClick={() => setSkillView(k)}
                  style={{ padding: "4px 10px", border: 0, borderRadius: 6, fontSize: 12, cursor: "pointer", color: "#ecebf3", background: skillView === k ? "rgba(255,255,255,.14)" : "transparent" }}
                >
                  {l}
                </button>
              ))}
            </div>
          }
        >
          <div className="osd-skills" style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "200px minmax(0,1fr)" }}>
            <div style={{ padding: "12px 10px", borderRight: "1px solid rgba(255,255,255,.06)", display: "flex", flexDirection: "column", gap: 2, overflow: "auto", background: "rgba(255,255,255,.02)" }}>
              {data.skills.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={skillCat === i}
                  onClick={() => setSkillCat(i)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    padding: "9px 10px",
                    border: 0,
                    borderRadius: 8,
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#ecebf3",
                    background: skillCat === i ? "rgba(63,207,154,.16)" : "transparent",
                  }}
                >
                  <span style={{ ...EYEBROW, fontSize: 10, letterSpacing: ".05em" }}>
                    {pad2(i + 1)} {c.eyebrow}
                  </span>
                  <span style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 500 }}>
                    <span>{c.title}</span>
                    <span style={{ ...MONO, opacity: 0.5, fontSize: 11 }}>{pad2(c.items.length)}</span>
                  </span>
                </button>
              ))}
            </div>
            {skillView === "grid" ? (
              <div style={{ padding: 16, overflow: "auto", display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 10, alignContent: "start" }}>
                {cat.items.map((it) => (
                  <div
                    key={it.name}
                    data-skill=""
                    style={{ display: "flex", flexDirection: "column", gap: 10, padding: 14, borderRadius: 12, background: "rgba(255,255,255,.045)", border: "1px solid rgba(255,255,255,.07)" }}
                  >
                    <SkillBadge name={it.name} icon={it.icon} />
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{it.name}</span>
                    <span style={{ fontSize: 12.5, lineHeight: 1.45, color: "#a9a8bd" }}>{it.d}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ ...MONO, padding: "16px 18px", overflow: "auto", fontSize: 12.5, lineHeight: 1.75, background: "rgba(0,0,0,.25)" }}>
                {jsonLines.map((parts, i) => (
                  <div key={i} style={{ display: "flex", gap: 14, whiteSpace: "pre" }}>
                    <span style={{ width: 22, textAlign: "right", color: "#55546a", flexShrink: 0 }}>{i + 1}</span>
                    <span>
                      {parts.map((pt, j) => (
                        <span key={j} style={{ color: pt.c }}>
                          {pt.t}
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Win>
      ) : null}

      {/* ============ MAIL ============ */}
      {open.contact ? (
        <Win id="contact" title="Contact — Let's talk" fullHref="/contact" {...handlers("contact")}>
          <div style={{ flex: 1, minHeight: 0, overflow: "auto", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,320px),1fr))" }}>
            <aside style={{ display: "flex", flexDirection: "column", gap: 22, padding: 26, borderRight: "1px solid rgba(255,255,255,.07)", background: "rgba(255,255,255,.02)" }}>
              <div style={{ ...EYEBROW, display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 7, color: "#cfcee0" }}>
                  <span className="os-pulse" style={{ width: 7, height: 7, borderRadius: "50%", background: "#3ddc84" }} />
                  Usually replies within a day
                </span>
                <span suppressHydrationWarning>
                  {P.location.split(",")[0]}, LK — {lkTime}
                </span>
              </div>
              <h2 style={{ margin: 0, fontSize: 64, fontWeight: 600, lineHeight: 0.88, letterSpacing: "-0.055em" }}>
                Let&apos;s
                <br />
                <span style={{ fontWeight: 300, color: "#ff7a5c" }}>talk.</span>
              </h2>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: "#cfcee0", textWrap: "pretty" }}>
                Internships, academic collaborations, code review, or just a thoughtful technical conversation — I read every message, and I&apos;ll reply at the address you provide.
              </p>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ ...EYEBROW, marginBottom: 6 }}>02 — Direct</span>
                {(
                  [
                    ["email", "Email", P.email, `mailto:${P.email}`],
                    ["phone", "Phone", P.phone, `tel:${P.phoneHref}`],
                  ] as const
                ).map(([k, label, value, href], i) => (
                  <div
                    key={k}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      padding: "11px 0",
                      borderTop: "1px solid rgba(255,255,255,.07)",
                      borderBottom: i === 1 ? "1px solid rgba(255,255,255,.07)" : undefined,
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                      <span style={{ fontSize: 12, color: "#8d8ca3" }}>{label}</span>
                      <a href={href} style={{ fontSize: 16, fontWeight: 500 }}>
                        {value}
                      </a>
                    </div>
                    <button type="button" onClick={() => copy(k, value)} className="osd-copy">
                      {copied === k ? "Copied ✓" : "Copy"}
                    </button>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {data.socials.map((so) => (
                  <a key={so.platform} href={so.url} target="_blank" rel="noopener" className="osd-social">
                    {so.label}
                    <ArrowUpRight size={11} aria-hidden style={{ opacity: 0.7 }} />
                  </a>
                ))}
              </div>
              <figure style={{ margin: 0, padding: "16px 18px", borderRadius: 12, background: "rgba(255,122,92,.09)", border: "1px solid rgba(255,122,92,.2)", display: "flex", flexDirection: "column", gap: 10 }}>
                <blockquote style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55, color: "#f6ddd6" }}>“{P.quote}”</blockquote>
                <figcaption style={{ ...EYEBROW, color: "#ffb4a2" }}>{P.name}</figcaption>
              </figure>
            </aside>
            <form ref={mailFormRef} onSubmit={sendMail} style={{ display: "flex", flexDirection: "column", gap: 20, padding: 26 }}>
              <span style={EYEBROW}>01 — Send a message</span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 20 }}>
                <label className="osd-field">
                  <span style={EYEBROW}>Name</span>
                  <input name="name" required autoComplete="name" placeholder="Your full name" maxLength={200} />
                </label>
                <label className="osd-field">
                  <span style={EYEBROW}>Email</span>
                  <input name="email" type="email" required autoComplete="email" placeholder="you@company.com" />
                </label>
              </div>
              <label className="osd-field">
                <span style={EYEBROW}>Subject</span>
                <input name="subject" placeholder="Internship, collaboration, or technical question" maxLength={500} />
              </label>
              <SpamTraps />
              <label className="osd-field" style={{ flex: 1, minHeight: 140 }}>
                <span style={EYEBROW}>Message</span>
                <textarea
                  name="message"
                  required
                  placeholder="Introduce yourself and what you'd like to discuss—coursework, open source, a role, or a build idea."
                  style={{ flex: 1, minHeight: 120, resize: "none", lineHeight: 1.6 }}
                />
              </label>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <span role="status" aria-live="polite" style={{ fontSize: 12.5, color: mail.state === "error" ? "#ff8a82" : "#8d8ca3", maxWidth: 360 }}>
                  {mail.state === "error" ? mail.error : "I'll reply at the address you provide."}
                </span>
                <button
                  type="submit"
                  disabled={mail.state === "sending"}
                  className="osd-send"
                  style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 20px", border: 0, borderRadius: 10, color: "#240a04", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
                >
                  {mail.state === "sending" ? "Sending…" : "Send message ↗"}
                </button>
              </div>
            </form>
          </div>
        </Win>
      ) : null}

      {/* ============ PROJECT VIEWER ============ */}
      {/* ============ BROWSER ============ */}
      {open.browser ? (
        <Win id="browser" title={`Browser — ${data.socials.find((x) => x.platform === browserTab)?.label ?? ""}`} {...handlers("browser")}>
          <BrowserBody socials={data.socials} tab={browserTab} onTab={setBrowserTab} profile={data.profile} />
        </Win>
      ) : null}

      {open.project && v ? (
        <Win
          id="project"
          title={`${v.slug}.case-study`}
          fullHref={`/projects/${v.slug}`}
          {...handlers("project")}
          extra={
            <div style={{ display: "flex", gap: 4 }}>
              <button
                type="button"
                className="osd-nav"
                aria-label="Previous project"
                onClick={() => openProject(projects[(vi - 1 + projects.length) % projects.length].slug)}
              >
                ‹
              </button>
              <button type="button" className="osd-nav" aria-label="Next project" onClick={() => openProject(projects[(vi + 1) % projects.length].slug)}>
                ›
              </button>
            </div>
          }
        >
          <div data-viewer-body="" style={{ flex: 1, overflow: "auto", padding: 22, display: "flex", flexDirection: "column", gap: 18 }}>
            <ProjectCover key={v.slug} src={v.cover} title={v.title} categories={v.categories} ratio="16/8" radius={12} initialsSize={64}>
              <span style={{ ...MONO, position: "absolute", top: 12, left: 14, fontSize: 11, color: "#ecebf3", textShadow: "0 1px 3px rgba(0,0,0,.8)" }}>
                {pad2(vi + 1)} / {pad2(projects.length)}
              </span>
              {v.featured ? (
                <span
                  style={{
                    ...MONO,
                    position: "absolute",
                    top: 10,
                    right: 10,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "#f0b44c",
                    color: "#231703",
                    fontSize: 10.5,
                    textTransform: "uppercase",
                  }}
                >
                  Featured
                </span>
              ) : null}
            </ProjectCover>
            <span style={{ ...EYEBROW, color: "#f0b44c" }}>{v.categories.join(" · ")}</span>
            <h2 style={{ margin: 0, fontSize: 32, fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.05, textWrap: "balance" }}>{v.title}</h2>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "#cfcee0", textWrap: "pretty" }}>{v.description}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span style={EYEBROW}>Stack</span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {v.tech.map((t) => (
                  <span key={t} className="osd-chip" style={{ padding: "5px 10px", borderRadius: 7, fontSize: 11.5, color: "#ecebf3" }}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
              <Link href={`/projects/${v.slug}`} className="osd-btn" style={{ background: "#f0b44c", color: "#231703", fontWeight: 600 }}>
                Read the full case study
              </Link>
              {v.liveLink ? (
                <a href={v.liveLink} target="_blank" rel="noopener" className="osd-btn" style={{ background: "rgba(255,255,255,.08)" }}>
                  Live demo ↗
                </a>
              ) : null}
              {v.githubLink ? (
                <a href={v.githubLink} target="_blank" rel="noopener" className="osd-btn" style={{ background: "rgba(255,255,255,.08)" }}>
                  Source ↗
                </a>
              ) : null}
            </div>
          </div>
        </Win>
      ) : null}

      {/* message-sent toast */}
      <div
        ref={toastRef}
        role="status"
        style={{
          position: "absolute",
          right: 20,
          top: 46,
          zIndex: 900,
          width: 320,
          display: "none",
          gap: 12,
          alignItems: "flex-start",
          padding: 14,
          borderRadius: 16,
          background: "rgba(28,29,46,.9)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,.12)",
          boxShadow: "0 24px 60px -20px rgba(0,0,0,.7)",
        }}
      >
        <span style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, background: "linear-gradient(180deg,#ffab93,#e44a2f)", display: "grid", placeItems: "center" }}>
          <MailIcon size={18} color="#fff" aria-hidden />
        </span>
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <span style={{ fontSize: 13.5, fontWeight: 600 }}>Message sent</span>
          <span style={{ fontSize: 13, color: "#a9a8bd", lineHeight: 1.4 }}>Thanks — I&apos;ll get back to you soon at the address you provided.</span>
        </div>
      </div>

      {/* boot screen */}
      <div
        ref={bootRef}
        data-boot=""
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 900,
          background: "#05050b",
          display: "none",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 26,
          color: "#ecebf3",
        }}
      >
        <div data-boot-logo="" style={{ filter: "drop-shadow(0 30px 60px rgba(91,99,230,.6))" }}>
          <LogoMark size={92} radius={18} />
        </div>
        <div data-boot-name="" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 21, fontWeight: 600, letterSpacing: "-0.02em" }}>Sandun OS</span>
          <span style={{ ...EYEBROW, fontSize: 11.5, letterSpacing: ".08em" }}>{P.role}</span>
        </div>
        <div data-boot-track="" style={{ width: 200, height: 4, borderRadius: 4, background: "rgba(255,255,255,.1)", overflow: "hidden" }}>
          <div ref={bootBarRef} style={{ height: "100%", width: "100%", borderRadius: 4, background: "#ecebf3", transform: "scaleX(0)", transformOrigin: "left" }} />
        </div>
        <span ref={bootMsgRef} style={{ ...MONO, height: 14, fontSize: 11, color: "#6d6c84" }}>
          Starting up…
        </span>
      </div>
      <noscript>
        <style>{`[data-boot]{display:none!important}`}</style>
      </noscript>

      <style>{`
        .osd-light{width:12px;height:12px;border-radius:50%;border:0;padding:0;color:transparent;font-size:10px;line-height:12px;font-weight:700;cursor:pointer;flex-shrink:0}
        .osd-light[data-k=close]{background:#ff5f57}.osd-light[data-k=min]{background:#febc2e}.osd-light[data-k=max]{background:#28c840}
        [data-drag]:hover .osd-light[data-k=close]{color:rgba(60,0,0,.75)}
        [data-drag]:hover .osd-light[data-k=min]{color:rgba(90,50,0,.75)}
        [data-drag]:hover .osd-light[data-k=max]{color:rgba(0,60,0,.75)}
        .osd-full{flex-shrink:0;width:24px;height:22px;border-radius:6px;display:grid;place-items:center;background:rgba(255,255,255,.06);color:#cfcee0}
        .osd-full:hover{background:rgba(255,255,255,.14);color:#fff}
        .osd-widget{border-radius:22px;background:rgba(20,21,34,.5);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);border:1px solid rgba(255,255,255,.1)}
        button.osd-widget:hover{border-color:rgba(240,180,76,.4)}
        .osd-btn{display:inline-flex;align-items:center;padding:10px 16px;border:0;border-radius:9px;color:#ecebf3;font-size:13.5px;font-weight:500;cursor:pointer;transition:filter .15s}
        .osd-btn:hover{filter:brightness(1.12)}
        .osd-chip{background:rgba(255,255,255,.07);font-family:var(--font-geist-mono),monospace;color:#cfcee0}
        .osd-nav{width:28px;height:24px;border:0;border-radius:6px;background:rgba(255,255,255,.07);color:#ecebf3;cursor:pointer}
        .osd-nav:hover{background:rgba(255,255,255,.14)}
        .osd-copy{flex-shrink:0;padding:6px 11px;border:1px solid rgba(255,255,255,.14);border-radius:8px;background:transparent;color:#ecebf3;font-family:var(--font-geist-mono),monospace;font-size:11px;cursor:pointer}
        .osd-copy:hover{background:rgba(255,255,255,.08)}
        .osd-social{display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.12);font-size:13px;color:#ecebf3}
        .osd-social:hover{background:rgba(255,255,255,.08);color:#fff}
        .osd-field{display:flex;flex-direction:column;gap:2px}
        .osd-field input,.osd-field textarea{width:100%;padding:11px 13px;border:1px solid rgba(255,255,255,.14);border-radius:10px;outline:none;background:rgba(255,255,255,.05);color:#ecebf3;font:inherit;font-size:14.5px;transition:border-color .2s,background-color .2s,box-shadow .2s}
        .osd-field input:hover,.osd-field textarea:hover{background:rgba(255,255,255,.07)}
        .osd-field input:focus,.osd-field textarea:focus{border-color:#ff7a5c;background:rgba(255,122,92,.07);box-shadow:0 0 0 3px rgba(255,122,92,.18)}
        .osd-send{background:#ff7a5c}.osd-send:hover:not(:disabled){background:#ff9378}.osd-send:disabled{opacity:.7;cursor:progress}
        @media (max-width:859px){
          .osd-projects{grid-template-columns:1fr !important;grid-template-rows:auto 1fr}
          .osd-projects>div:first-child{flex-direction:row !important;overflow-x:auto;border-right:0 !important;border-bottom:1px solid rgba(255,255,255,.06)}
          .osd-projects>div:first-child>span{display:none}
          .osd-projects>div:first-child>button{flex-shrink:0}
          .osd-proj-detail{display:none !important}
          .osd-skills{grid-template-columns:1fr !important;grid-template-rows:auto 1fr}
          .osd-skills>div:first-child{flex-direction:row !important;overflow-x:auto;border-right:0 !important;border-bottom:1px solid rgba(255,255,255,.06)}
          .osd-skills>div:first-child>button{flex-shrink:0}
        }
      `}</style>
    </div>
  );
}
