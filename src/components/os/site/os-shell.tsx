"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ArrowUpRight, FolderOpen, Mail, PenLine, Search, Sparkles } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { LogoMark } from "@/components/os/logo";
import { OS_APPS, WALLPAPERS, type OsApp } from "./apps";
import { useOs } from "./os-context";

const BASE = 50;
const MAX = 84;
const RANGE = 160;

type Action =
  | { type: "app"; app: OsApp }
  | { type: "project"; slug: string }
  | { type: "copy"; value: string }
  | { type: "link"; url: string; platform: string }
  | { type: "wallpaper"; index: number };
type Cmd = { label: string; kind: string; grad: string; icon: React.ReactNode; action: Action };

function activeFromPath(pathname: string): { id: OsApp["id"]; label?: string } {
  if (pathname.startsWith("/projects/")) return { id: "projects", label: "Case Study" };
  if (pathname.startsWith("/projects")) return { id: "projects" };
  if (pathname.startsWith("/about")) return { id: "about" };
  if (pathname.startsWith("/skills")) return { id: "skills" };
  if (pathname.startsWith("/contact")) return { id: "contact" };
  return { id: "home" };
}

function Glyph({ app, size }: { app: OsApp; size: number }) {
  const I = app.icon;
  return <I size={size} color="#fff" strokeWidth={2} aria-hidden />;
}

export function OsShell() {
  const { data, registerShell, booting, desktop, wallpaper, setWallpaper } = useOs();
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [menu, setMenu] = useState<null | "go" | "view">(null);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState(0);
  const [narrow, setNarrow] = useState(false);

  const barRef = useRef<HTMLElement>(null);
  const dockRef = useRef<HTMLElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);

  const isDesktop = !!desktop && pathname === "/";
  const pageActive = activeFromPath(pathname);
  const activeId = isDesktop ? desktop!.active : pageActive.id;
  const activeApp = OS_APPS.find((a) => a.id === activeId);
  const activeLabel = isDesktop ? (activeApp?.label ?? "Desktop") : (pageActive.label ?? activeApp?.label ?? "Desktop");

  const github = data.socials.find((s) => s.platform === "github");
  const blog = data.socials.find((s) => s.platform === "blog");
  const dockLinks = [
    github ? { id: "github", label: "GitHub", url: github.url, grad: "linear-gradient(180deg,#4d4e60,#1b1c26)", icon: <SiGithub size={24} color="#fff" aria-hidden /> } : null,
    blog ? { id: "blog", label: "Blog", url: blog.url, grad: "linear-gradient(180deg,#cdb0ff,#7446dc)", icon: <PenLine size={24} color="#fff" aria-hidden /> } : null,
  ].filter(Boolean) as { id: string; label: string; url: string; grad: string; icon: React.ReactNode }[];

  /* ---------- dock helpers ---------- */
  const bounce = useCallback((id: string, times = 2) => {
    const it = dockRef.current?.querySelector(`[data-app="${id}"] [data-ic]`);
    if (!it || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap
      .timeline()
      .to(it, { y: -22, duration: 0.26, ease: "power2.out", repeat: times * 2 - 1, yoyo: true })
      .to(it, { y: 0, duration: 0.15 });
  }, []);

  const dockPoint = useCallback((id: string) => {
    const it = dockRef.current?.querySelector(`[data-app="${id}"] [data-ic]`);
    if (!it) return { x: innerWidth / 2, y: innerHeight - 34 };
    const b = it.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  }, []);

  const intro = useCallback(() => {
    if (!barRef.current || !dockRef.current) return;
    // fromTo with explicit end values: running twice can never leave the dock invisible.
    gsap.fromTo(barRef.current, { yPercent: -100 }, { yPercent: 0, duration: 0.6, ease: "expo.out", overwrite: true, clearProps: "transform" });
    gsap.fromTo(dockRef.current, { y: 80 }, { y: 0, duration: 0.7, ease: "expo.out", overwrite: true, clearProps: "transform" });
    gsap.fromTo(dockRef.current.querySelectorAll("[data-ic]"), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.7)", stagger: 0.04, delay: 0.1, overwrite: true, clearProps: "opacity,transform" });
  }, []);

  const openPalette = useCallback(() => {
    setPalette(true);
    setMenu(null);
    setQuery("");
    setSel(0);
  }, []);

  useEffect(() => {
    registerShell({ bounce, dockPoint, openPalette, intro });
    return () => registerShell(null);
  }, [registerShell, bounce, dockPoint, openPalette, intro]);

  /* ---------- app launching ---------- */
  const launch = useCallback(
    (app: OsApp, e?: React.MouseEvent, fromDock = false) => {
      setMenu(null);
      setPalette(false);
      if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return; // let the browser open a tab
      e?.preventDefault();
      if (isDesktop && desktop) {
        desktop.open(app.id, fromDock);
        return;
      }
      if (app.href === pathname) {
        bounce(app.id, 1);
        return;
      }
      bounce(app.id, 1);
      window.setTimeout(() => router.push(app.href), 380);
    },
    [isDesktop, desktop, pathname, bounce, router],
  );

  const openProject = useCallback(
    (slug: string) => {
      setPalette(false);
      if (isDesktop && desktop) desktop.open(`project:${slug}`);
      else router.push(`/projects/${slug}`);
    },
    [isDesktop, desktop, router],
  );

  // Warm the GitHub data while idle so the browser window opens instantly.
  const ghWarm = github?.ghUser;
  useEffect(() => {
    if (!ghWarm) return;
    const run = () => void fetch(`/api/os/github?user=${encodeURIComponent(ghWarm)}`).catch(() => undefined);
    const w = window as unknown as { requestIdleCallback?: (cb: () => void) => number };
    const id = w.requestIdleCallback ? w.requestIdleCallback(run) : window.setTimeout(run, 3000);
    return () => void (w.requestIdleCallback ? undefined : window.clearTimeout(id));
  }, [ghWarm]);

  /* ---------- clock, menus, keyboard ---------- */
  useEffect(() => {
    const tick = () => {
      let t = "";
      try {
        t = new Intl.DateTimeFormat("en-GB", {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: "Asia/Colombo",
        })
          .format(new Date())
          .replace(",", "");
      } catch {
        /* ignore */
      }
      if (clockRef.current) clockRef.current.textContent = t;
    };
    tick();
    const id = window.setInterval(tick, 15_000);
    const onResize = () => setNarrow(innerWidth < 760);
    onResize();
    window.addEventListener("resize", onResize);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node)) return;
      setMenu(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("click", close);
    window.addEventListener("keydown", esc);
    if (menuRef.current) gsap.fromTo(menuRef.current, { opacity: 0, y: -6, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: "power3.out", transformOrigin: "top left" });
    return () => {
      document.removeEventListener("click", close);
      window.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const results: Cmd[] = useMemo(() => {
    const pj = OS_APPS.find((a) => a.id === "projects")!;
    const ml = OS_APPS.find((a) => a.id === "contact")!;
    const cmds: Cmd[] = [];
    OS_APPS.forEach((a) => cmds.push({ label: `Open ${a.label}`, kind: "App", grad: a.grad, icon: <Glyph app={a} size={15} />, action: { type: "app", app: a } }));
    data.projects.forEach((p) =>
      cmds.push({
        label: p.title,
        kind: p.categories.join(" · "),
        grad: pj.grad,
        icon: <FolderOpen size={15} color="#fff" aria-hidden />,
        action: { type: "project", slug: p.slug },
      }),
    );
    cmds.push({
      label: `Copy email — ${data.profile.email}`,
      kind: "Action",
      grad: ml.grad,
      icon: <Mail size={15} color="#fff" aria-hidden />,
      action: { type: "copy", value: data.profile.email },
    });
    data.socials.forEach((s) =>
      cmds.push({
        label: `Go to ${s.label}`,
        kind: "Link ↗",
        grad: "linear-gradient(180deg,#4d4e60,#1b1c26)",
        icon: <ArrowUpRight size={15} color="#fff" aria-hidden />,
        action: { type: "link", url: s.url, platform: s.platform },
      }),
    );
    WALLPAPERS.forEach((w, i) =>
      cmds.push({
        label: `Wallpaper: ${w.label}`,
        kind: "View",
        grad: `linear-gradient(135deg,${w.a},${w.b})`,
        icon: <Sparkles size={15} color="#fff" aria-hidden />,
        action: { type: "wallpaper", index: i },
      }),
    );
    const q = query.trim().toLowerCase();
    return q ? cmds.filter((c) => `${c.label} ${c.kind}`.toLowerCase().includes(q)) : cmds;
  }, [data, query]);

  const run = useCallback(
    (cmd: Cmd) => {
      const a = cmd.action;
      setPalette(false);
      if (a.type === "app") launch(a.app);
      else if (a.type === "project") openProject(a.slug);
      else if (a.type === "copy") navigator.clipboard?.writeText(a.value).catch(() => undefined);
      else if (a.type === "link") {
        if (isDesktop && desktop) desktop.open(`browser:${a.platform}`);
        else window.open(a.url, "_blank", "noopener");
      }
      else setWallpaper(a.index);
    },
    [launch, openProject, setWallpaper, isDesktop, desktop],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (palette) setPalette(false);
        else openPalette();
        return;
      }
      if (!palette) return;
      if (e.key === "Escape") setPalette(false);
      else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSel((s) => Math.min(results.length - 1, s + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSel((s) => Math.max(0, s - 1));
      } else if (e.key === "Enter" && results[sel]) {
        e.preventDefault();
        run(results[sel]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [palette, results, sel, openPalette, run]);

  useEffect(() => {
    if (!palette) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    if (paletteRef.current) gsap.fromTo(paletteRef.current, { opacity: 0, y: -14, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "expo.out" });
    return () => window.clearTimeout(t);
  }, [palette]);

  useEffect(() => {
    paletteRef.current?.querySelector(`[data-idx="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  /* ---------- dock magnification + intro ---------- */
  useEffect(() => {
    const dock = dockRef.current;
    const tip = tipRef.current;
    if (!dock || !tip) return;
    let mx: number | null = null;
    let hover: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") mx = e.clientX;
      hover = (e.target as HTMLElement).closest?.("[data-dock]") as HTMLElement | null;
    };
    const onLeave = () => {
      mx = null;
      hover = null;
      tip.style.opacity = "0";
    };
    dock.addEventListener("pointermove", onMove);
    dock.addEventListener("pointerleave", onLeave);
    const sizes = new WeakMap<Element, number>();
    const tick = () => {
      const base = innerWidth < 560 ? Math.max(30, Math.min(BASE, (innerWidth - 56) / 9.6)) : BASE;
      const max = base === BASE ? MAX : base;
      dock.querySelectorAll<HTMLElement>("[data-dock]").forEach((it) => {
        const ic = it.querySelector<HTMLElement>("[data-ic]");
        if (!ic) return;
        const b = it.getBoundingClientRect();
        const c = b.left + b.width / 2;
        let t = base;
        if (mx != null) {
          const k = Math.max(0, 1 - Math.abs(mx - c) / RANGE);
          t = base + (max - base) * (k * k * (3 - 2 * k));
        }
        const cur = sizes.get(ic) ?? BASE;
        const nx = cur + (t - cur) * 0.28;
        if (Math.abs(nx - cur) > 0.05 || !sizes.has(ic)) {
          sizes.set(ic, nx);
          ic.style.width = `${nx.toFixed(2)}px`;
          ic.style.height = `${nx.toFixed(2)}px`;
          ic.style.borderRadius = `${(nx * 0.24).toFixed(2)}px`;
        }
      });
      if (hover && mx != null) {
        const ic = hover.querySelector("[data-ic]");
        if (ic) {
          const b = ic.getBoundingClientRect();
          tip.textContent = hover.dataset.tip ?? "";
          tip.style.left = `${b.left + b.width / 2}px`;
          tip.style.top = `${b.top - 10}px`;
          tip.style.opacity = "1";
        }
      }
    };
    gsap.ticker.add(tick);

    // The menu bar and dock are always there from the first paint; only a light entrance plays.
    // Entrance only on a session's first visit (while the boot screen runs); reloads just show it.
    // On the boot screen the bar and dock stay off-screen like a real OS; the desktop calls intro() when boot ends.
    if (booting.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(barRef.current, { yPercent: -100 });
      gsap.set(dock, { y: 80 });
      gsap.set(dock.querySelectorAll("[data-ic]"), { opacity: 0 });
    }
    return () => {
      gsap.ticker.remove(tick);
      dock.removeEventListener("pointermove", onMove);
      dock.removeEventListener("pointerleave", onLeave);
    };
  }, [booting, intro]);

  const dot = (id: string) =>
    id === "home" || (isDesktop ? desktop!.openApps.includes(id) : id === pageActive.id) ? 1 : 0;

  const menuItemStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    padding: "7px 10px",
    borderRadius: 7,
    fontSize: 13.5,
    color: "#ecebf3",
    border: 0,
    background: "transparent",
    cursor: "pointer",
    textAlign: "left" as const,
    width: "100%",
  };

  return (
    <>
      <header
        ref={barRef}
        className="os-menubar"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: 32,
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "0 10px 0 12px",
          fontSize: 13,
          color: "#ecebf3",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
          <Link
            href="/"
            onClick={(e) => {
              if (isDesktop && desktop) {
                e.preventDefault();
                desktop.open("home");
              }
            }}
            className="osh-btn"
            style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}
          >
            <LogoMark size={18} radius={16} />
            Sandun OS
          </Link>
          <span className="osh-hide-xs" style={{ padding: "4px 10px", fontWeight: 600, whiteSpace: "nowrap" }}>
            {activeLabel}
          </span>
          <button
            type="button"
            className="osh-btn"
            aria-haspopup="menu"
            aria-expanded={menu === "go"}
            data-on={menu === "go" || undefined}
            onClick={(e) => {
              e.stopPropagation();
              setMenu((m) => (m === "go" ? null : "go"));
            }}
          >
            Go
          </button>
          <button
            type="button"
            className="osh-btn"
            aria-haspopup="menu"
            aria-expanded={menu === "view"}
            data-on={menu === "view" || undefined}
            onClick={(e) => {
              e.stopPropagation();
              setMenu((m) => (m === "view" ? null : "view"));
            }}
          >
            View
          </button>
        </div>
        <div className="os-mono" style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, whiteSpace: "nowrap" }}>
          {data.profile.openToWork && !narrow ? (
            <span style={{ display: "flex", alignItems: "center", gap: 7, padding: "4px 10px" }}>
              <span className="os-pulse" style={{ width: 7, height: 7, borderRadius: "50%", background: "#3ddc84" }} />
              Open to internships
            </span>
          ) : null}
          <button type="button" onClick={openPalette} aria-label="Search (Ctrl K)" className="osh-btn os-mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
            <Search size={13} aria-hidden />
            <span className="osh-hide-xs">⌘K</span>
          </button>
          <span ref={clockRef} suppressHydrationWarning style={{ padding: "4px 8px", fontVariantNumeric: "tabular-nums" }}>
            —
          </span>
        </div>
      </header>

      {menu ? (
        <div
          ref={menuRef}
          role="menu"
          className="osh-menu"
          style={{ position: "fixed", top: 36, left: menu === "go" ? 110 : 150, zIndex: 1001, minWidth: menu === "go" ? 230 : 240 }}
        >
          {menu === "go" ? (
            OS_APPS.map((a, i) => (
              <a key={a.id} role="menuitem" href={a.href} onClick={(e) => launch(a, e)} className="osh-item" style={menuItemStyle}>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 20, height: 20, borderRadius: 6, background: a.grad, display: "grid", placeItems: "center" }}>
                    <Glyph app={a} size={11} />
                  </span>
                  {a.label}
                </span>
                <span className="os-mono" style={{ fontSize: 11, opacity: 0.5 }}>
                  ⌘{i + 1}
                </span>
              </a>
            ))
          ) : (
            <>
              <span className="os-mono" style={{ padding: "6px 10px", fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", opacity: 0.5 }}>
                Wallpaper
              </span>
              {WALLPAPERS.map((w, i) => (
                <button
                  key={w.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={wallpaper === i}
                  onClick={() => {
                    setWallpaper(i);
                    setMenu(null);
                  }}
                  className="osh-item"
                  style={menuItemStyle}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ width: 18, height: 18, borderRadius: 5, border: "1px solid rgba(255,255,255,.2)", background: `linear-gradient(135deg,${w.a},${w.b})` }} />
                    {w.label}
                  </span>
                  <span>{wallpaper === i ? "✓" : ""}</span>
                </button>
              ))}
              <span style={{ height: 1, margin: "5px 8px", background: "rgba(255,255,255,.08)" }} />
              <button type="button" role="menuitem" onClick={openPalette} className="osh-item" style={menuItemStyle}>
                <span>Spotlight search</span>
                <span style={{ opacity: 0.5 }}>⌘K</span>
              </button>
            </>
          )}
        </div>
      ) : null}

      <nav
        ref={dockRef}
        aria-label="Dock"
        style={{
          position: "fixed",
          left: 0,
          right: 0,
          marginInline: "auto",
          width: "fit-content",
          bottom: 8,
          zIndex: 1000,
          display: "flex",
          alignItems: "flex-end",
          gap: 2,
          padding: "6px 8px",
          maxWidth: "calc(100vw - 16px)",
          borderRadius: 24,
          background: "rgba(40,41,62,.34)",
          backdropFilter: "blur(26px) saturate(1.8)",
          WebkitBackdropFilter: "blur(26px) saturate(1.8)",
          border: "1px solid rgba(255,255,255,.14)",
          boxShadow: "0 24px 60px -24px rgba(0,0,0,.75), inset 0 1px 0 rgba(255,255,255,.12)",
        }}
      >
        {OS_APPS.map((a) => (
          <a
            key={a.id}
            href={a.href}
            onClick={(e) => launch(a, e, true)}
            data-dock=""
            data-app={a.id}
            data-tip={a.label}
            aria-label={a.label}
            className="osh-dock-item"
          >
            <span
              data-ic=""
              style={{
                position: "relative",
                display: "grid",
                placeItems: "center",
                width: BASE,
                height: BASE,
                borderRadius: 12,
                background: a.grad,
                boxShadow: "inset 0 1px 0 rgba(255,255,255,.35), inset 0 -1px 0 rgba(0,0,0,.2), 0 8px 18px -8px rgba(0,0,0,.7)",
              }}
            >
              <span style={{ width: "52%", height: "52%", display: "grid", placeItems: "center" }}>
                <a.icon style={{ width: "100%", height: "100%" }} color="#fff" strokeWidth={2} aria-hidden />
              </span>
            </span>
            <span
              aria-hidden
              style={{
                position: "absolute",
                bottom: 0,
                width: 4,
                height: 4,
                borderRadius: "50%",
                background: "#ecebf3",
                boxShadow: "0 0 6px rgba(255,255,255,.6)",
                opacity: dot(a.id),
                transition: "opacity .3s",
              }}
            />
          </a>
        ))}
        {dockLinks.length ? <span aria-hidden style={{ flexShrink: 0, alignSelf: "stretch", width: 1, margin: "6px 6px 12px", background: "rgba(255,255,255,.18)" }} /> : null}
        {dockLinks.map((l) => (
          <a
            key={l.id}
            href={`/?open=browser:${l.id}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
              e.preventDefault();
              if (isDesktop && desktop) desktop.open(`browser:${l.id}`, true);
              else {
                bounce(`link-${l.id}`, 1);
                window.setTimeout(() => router.push(`/?open=browser:${l.id}`), 380);
              }
            }}
            data-dock=""
            data-app={`link-${l.id}`}
            data-tip={l.label}
            aria-label={`${l.label} browser`}
            className="osh-dock-item"
          >
            <span
              data-ic=""
              style={{
                position: "relative",
                display: "grid",
                placeItems: "center",
                width: BASE,
                height: BASE,
                borderRadius: 12,
                background: l.grad,
                boxShadow: "inset 0 1px 0 rgba(255,255,255,.3), 0 8px 18px -8px rgba(0,0,0,.7)",
              }}
            >
              {l.icon}
            </span>
            <span aria-hidden style={{ position: "absolute", bottom: 0, width: 4, height: 4, borderRadius: "50%", background: "#ecebf3", boxShadow: "0 0 6px rgba(255,255,255,.6)", opacity: dot(`link-${l.id}`), transition: "opacity .3s" }} />
          </a>
        ))}
      </nav>
      <span
        ref={tipRef}
        aria-hidden
        style={{
          position: "fixed",
          left: 0,
          top: 0,
          zIndex: 1001,
          padding: "5px 11px",
          borderRadius: 8,
          background: "rgba(36,37,56,.92)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255,255,255,.12)",
          fontSize: 12.5,
          whiteSpace: "nowrap",
          pointerEvents: "none",
          opacity: 0,
          transform: "translate(-50%,-100%)",
          transition: "opacity .15s",
          color: "#ecebf3",
        }}
      />

      {palette ? (
        <div
          onClick={() => setPalette(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
            background: "rgba(6,6,14,.4)",
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
            paddingTop: "14vh",
          }}
        >
          <div
            ref={paletteRef}
            role="dialog"
            aria-modal="true"
            aria-label="Spotlight search"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(640px,92vw)",
              borderRadius: 18,
              background: "rgba(30,31,48,.86)",
              backdropFilter: "blur(34px) saturate(1.6)",
              WebkitBackdropFilter: "blur(34px) saturate(1.6)",
              border: "1px solid rgba(255,255,255,.14)",
              boxShadow: "0 40px 100px -30px rgba(0,0,0,.8)",
              overflow: "hidden",
              color: "#ecebf3",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 18px", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
              <Search size={20} aria-hidden style={{ opacity: 0.8 }} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSel(0);
                }}
                placeholder="Spotlight — apps, projects, actions…"
                aria-label="Search apps, projects and actions"
                style={{ flex: 1, border: 0, outline: "none", background: "transparent", color: "#ecebf3", font: "inherit", fontSize: 18 }}
              />
              <span className="os-mono" style={{ fontSize: 11, opacity: 0.5 }}>
                esc
              </span>
            </div>
            <div role="listbox" style={{ maxHeight: 380, overflow: "auto", padding: 6 }}>
              {results.slice(0, 40).map((r, i) => (
                <button
                  key={`${r.kind}-${r.label}`}
                  type="button"
                  role="option"
                  aria-selected={i === sel}
                  data-idx={i}
                  onClick={() => run(r)}
                  onMouseEnter={() => setSel(i)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "9px 12px",
                    border: 0,
                    borderRadius: 10,
                    textAlign: "left",
                    cursor: "pointer",
                    color: "#ecebf3",
                    fontSize: 14,
                    background: i === sel ? "rgba(139,147,255,.24)" : "transparent",
                  }}
                >
                  <span style={{ width: 28, height: 28, borderRadius: 8, flexShrink: 0, background: r.grad, display: "grid", placeItems: "center" }}>{r.icon}</span>
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
                  <span className="os-mono" style={{ fontSize: 11, opacity: 0.5, whiteSpace: "nowrap" }}>
                    {r.kind}
                  </span>
                </button>
              ))}
              {results.length === 0 ? (
                <div style={{ padding: 22, textAlign: "center", fontSize: 14, opacity: 0.6 }}>No matches. Try “projects” or “mail”.</div>
              ) : null}
            </div>
            <div className="os-mono" style={{ display: "flex", gap: 16, padding: "10px 18px", borderTop: "1px solid rgba(255,255,255,.08)", fontSize: 11, opacity: 0.55 }}>
              <span>↑↓ navigate</span>
              <span>↵ open</span>
              <span>esc close</span>
            </div>
          </div>
        </div>
      ) : null}

      <style>{`
        .osh-btn{padding:4px 10px;border:0;border-radius:6px;background:transparent;color:#ecebf3;font:inherit;font-size:13px;cursor:pointer;transition:background-color .15s}
        .osh-btn:hover,.osh-btn[data-on]{background:rgba(255,255,255,.1);color:#ecebf3}
        .osh-menu{padding:6px;border-radius:12px;background:rgba(28,29,46,.82);backdrop-filter:blur(28px) saturate(1.6);-webkit-backdrop-filter:blur(28px) saturate(1.6);border:1px solid rgba(255,255,255,.12);box-shadow:0 24px 60px -20px rgba(0,0,0,.7);display:flex;flex-direction:column}
        .osh-item:hover,.osh-item:focus-visible{background:#5b63e6 !important;color:#fff !important;outline:none}
        .osh-dock-item{position:relative;flex-shrink:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 3px 6px}
        @media (max-width:520px){.osh-hide-xs{display:none}}
      `}</style>
    </>
  );
}
