"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import gsap from "gsap";
import {
  Check,
  CircleAlert,
  ExternalLink,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Settings,
  Share2,
  Sparkles,
  UserRound,
} from "lucide-react";
import { LogoMark } from "@/components/os/logo";
import { IconTile, OS_GRADS, useColomboClock } from "@/components/os/ui";
import { ConsoleContext, type AdminProjectRow } from "./console-context";
import { ProjectSheet } from "./project-sheet";
import { ImportSheet } from "./import-sheet";

const SECTIONS = [
  { id: "dashboard", label: "Dashboard", title: "System overview", href: "/admin/dashboard", icon: LayoutDashboard, grad: OS_GRADS.blue },
  { id: "projects", label: "Projects", title: "Projects", href: "/admin/projects", icon: FolderKanban, grad: OS_GRADS.amber },
  { id: "skills", label: "Skills", title: "Skills", href: "/admin/skills", icon: Sparkles, grad: OS_GRADS.green },
  { id: "about", label: "About", title: "About page", href: "/admin/about", icon: UserRound, grad: OS_GRADS.indigo },
  { id: "social", label: "Social links", title: "Social links", href: "/admin/social", icon: Share2, grad: OS_GRADS.violet },
  { id: "messages", label: "Messages", title: "Inbox", href: "/admin/messages", icon: Inbox, grad: OS_GRADS.coral },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function sectionFor(pathname: string) {
  const seg = pathname.split("/")[2] ?? "dashboard";
  const sec = SECTIONS.find((s) => s.id === seg) ?? SECTIONS[0];
  let title: string = sec.title;
  if (pathname.startsWith("/admin/projects/new")) title = "New project";
  else if (pathname.startsWith("/admin/projects/edit")) title = "Edit project";
  else if (pathname.startsWith("/admin/projects/import")) title = "Import from GitHub";
  const isSub = pathname.split("/").length > 3;
  return { sec, title, isSub };
}

type Sheet = { mode: "edit"; project: AdminProjectRow } | { mode: "import" } | null;

export function AdminConsole({
  children,
  projectCount,
  unreadCount,
}: {
  children: React.ReactNode;
  projectCount: number;
  unreadCount: number;
}) {
  const pathname = usePathname() ?? "/admin/dashboard";
  const router = useRouter();
  const { time } = useColomboClock();
  const { sec, title, isSub } = sectionFor(pathname);

  const winRef = useRef<HTMLElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const [q, setQ] = useState("");
  const [side, setSide] = useState(true);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error" }>({ text: "", tone: "ok" });

  // Reset search and close any sheet when the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setQ("");
    setSheet(null);
  }

  // Window "opens" once; narrow screens start with the sidebar folded.
  useLayoutEffect(() => {
    const narrow = window.innerWidth < 760;
    if (narrow) {
      if (sideRef.current) sideRef.current.style.width = "0px";
      requestAnimationFrame(() => setSide(false));
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !winRef.current) return;
    gsap.fromTo(winRef.current, { opacity: 0, scale: 0.96, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.8, ease: "expo.out", clearProps: "transform" });
  }, []);

  const toggleSide = useCallback(() => {
    setSide((open) => {
      const next = !open;
      if (sideRef.current) gsap.to(sideRef.current, { width: next ? 236 : 0, duration: 0.45, ease: "expo.inOut" });
      return next;
    });
  }, []);

  const flash = useCallback((text: string, tone: "ok" | "error" = "ok") => {
    setToast({ text, tone });
    const el = toastRef.current;
    if (!el) return;
    el.style.display = "flex";
    gsap.fromTo(el, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(
      () =>
        gsap.to(el, {
          opacity: 0,
          duration: 0.3,
          onComplete: () => {
            el.style.display = "none";
          },
        }),
      tone === "error" ? 3800 : 2000,
    );
  }, []);

  const logout = useCallback(() => {
    const done = async () => {
      await signOut({ redirect: false });
      window.location.href = "/admin/login?signedOut=1";
    };
    if (!winRef.current) return void done();
    gsap.to(winRef.current, { opacity: 0, scale: 0.97, duration: 0.35, ease: "power2.in", onComplete: () => void done() });
  }, []);

  const closeSheet = useCallback(() => setSheet(null), []);
  const ctx = useMemo(
    () => ({
      q,
      flash,
      openEdit: (project: AdminProjectRow) => setSheet({ mode: "edit", project }),
      openImport: () => setSheet({ mode: "import" }),
    }),
    [q, flash],
  );

  const showNew = sec.id === "dashboard" || (sec.id === "projects" && !isSub);
  const showSearch = !isSub && sec.id !== "about" && sec.id !== "social";

  return (
    <ConsoleContext.Provider value={ctx}>
      <div className="os-root" data-theme="os">
        {/* Menu bar */}
        <header
          className="os-menubar"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 32,
            zIndex: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "0 14px",
            fontSize: 13,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, whiteSpace: "nowrap", minWidth: 0 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700 }}>
              <LogoMark size={18} radius={16} />
              Admin Console
            </span>
            <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" }}>{sec.label}</span>
          </div>
          <div className="os-mono" style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12, whiteSpace: "nowrap" }}>
            <a href="/" target="_blank" rel="noopener" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              View site
              <ExternalLink size={12} aria-hidden style={{ opacity: 0.8 }} />
            </a>
            <span suppressHydrationWarning style={{ fontVariantNumeric: "tabular-nums" }}>
              {time}
            </span>
          </div>
        </header>

        {/* Console window */}
        <section
          ref={winRef}
          className="os-window"
          style={{
            position: "absolute",
            top: 46,
            left: "max(12px,2vw)",
            right: "max(12px,2vw)",
            bottom: "max(12px,2vw)",
            display: "flex",
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          <aside
            ref={sideRef}
            aria-label="Admin navigation"
            style={{
              width: 236,
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              background: "rgba(255,255,255,.035)",
              borderRight: "1px solid rgba(255,255,255,.07)",
              overflow: "hidden",
            }}
          >
            <div style={{ width: 236, display: "flex", flexDirection: "column", height: "100%" }}>
              <div aria-hidden style={{ height: 52, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", flexShrink: 0 }}>
                <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#ff5f57" }} />
                <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#febc2e" }} />
                <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#28c840" }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 16px 18px" }}>
                <span
                  aria-hidden
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,#aab0ff,#5059e0)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 14,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  SM
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>Sandun</span>
                  <span className="os-eyebrow" style={{ fontSize: 10.5 }}>
                    Administrator
                  </span>
                </div>
              </div>
              <span style={{ padding: "0 18px 6px", fontSize: 11, fontWeight: 600, color: "var(--os-ink-5)" }}>Manage</span>
              <nav style={{ display: "flex", flexDirection: "column", gap: 2, padding: "0 10px", flex: 1, overflow: "auto" }}>
                {SECTIONS.map((s) => {
                  const active = s.id === sec.id;
                  const badge = s.id === "projects" ? String(projectCount) : s.id === "messages" && unreadCount ? String(unreadCount) : "";
                  return (
                    <Link
                      key={s.id}
                      href={s.href}
                      aria-current={active ? "page" : undefined}
                      className="adm-nav"
                      data-active={active || undefined}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 11,
                        padding: "8px 10px",
                        borderRadius: 8,
                        fontSize: 13.5,
                      }}
                    >
                      <IconTile icon={s.icon} grad={s.grad} size={22} radius={6} glyph={12} />
                      <span style={{ flex: 1 }}>{s.label}</span>
                      {badge ? (
                        <span
                          className="os-mono"
                          aria-label={s.id === "messages" ? `${badge} unread` : `${badge} projects`}
                          style={{
                            fontSize: 11,
                            padding: "1px 7px",
                            borderRadius: 999,
                            background: s.id === "messages" ? "#ff5f57" : "rgba(255,255,255,.08)",
                            color: s.id === "messages" ? "#fff" : "var(--os-ink-3)",
                          }}
                        >
                          {badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: 10, borderTop: "1px solid rgba(255,255,255,.07)" }}>
                <button
                  type="button"
                  disabled
                  title="Coming soon"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 11,
                    padding: "8px 10px",
                    border: 0,
                    borderRadius: 8,
                    background: "transparent",
                    color: "var(--os-ink-5)",
                    font: "inherit",
                    fontSize: 13.5,
                    textAlign: "left",
                    cursor: "not-allowed",
                  }}
                >
                  <Settings size={16} aria-hidden style={{ opacity: 0.5 }} />
                  Settings
                  <span style={{ marginLeft: "auto", fontSize: 11 }}>Soon</span>
                </button>
                <button type="button" onClick={logout} className="adm-logout">
                  <LogOut size={16} aria-hidden style={{ opacity: 0.8 }} />
                  Log out
                </button>
              </div>
            </div>
          </aside>

          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div
              style={{
                height: 52,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "0 clamp(12px,2vw,22px)",
                borderBottom: "1px solid rgba(255,255,255,.07)",
              }}
            >
              <button
                type="button"
                onClick={toggleSide}
                aria-label={side ? "Hide sidebar" : "Show sidebar"}
                aria-expanded={side}
                className="os-icon-btn"
                style={{ width: 30, height: 28, borderRadius: 7 }}
              >
                <span style={{ width: 16, height: 12, border: "1.6px solid #cfcee0", borderRadius: 3, position: "relative" }}>
                  <span style={{ position: "absolute", left: 3, top: 0, bottom: 0, width: 1.6, background: "#cfcee0" }} />
                </span>
              </button>
              <h1 style={{ margin: 0, fontSize: 15, fontWeight: 600, flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {title}
              </h1>
              {showSearch ? (
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    width: "min(240px,30vw)",
                    padding: "6px 10px",
                    borderRadius: 8,
                    background: "rgba(255,255,255,.06)",
                    border: "1px solid rgba(255,255,255,.06)",
                  }}
                >
                  <Search size={13} aria-hidden style={{ flexShrink: 0, opacity: 0.6 }} />
                  <span className="sr-only">Search</span>
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search"
                    type="search"
                    style={{ flex: 1, minWidth: 0, border: 0, outline: "none", background: "transparent", color: "#ecebf3", font: "inherit", fontSize: 13 }}
                  />
                </label>
              ) : null}
              {showNew ? (
                <Link href="/admin/projects/new" className="os-btn os-btn-primary">
                  <Plus size={13} aria-hidden />
                  <span className="adm-hide-sm">New project</span>
                </Link>
              ) : null}
            </div>

            <main key={pathname} style={{ flex: 1, minHeight: 0, overflow: "auto", position: "relative" }}>
              {children}
            </main>
          </div>
        </section>

        {sheet ? (
          <div
            onClick={closeSheet}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 30,
              background: "rgba(6,6,14,.45)",
              backdropFilter: "blur(3px)",
              WebkitBackdropFilter: "blur(3px)",
            }}
          >
            {sheet.mode === "edit" ? (
              <ProjectSheet
                project={sheet.project}
                onClose={closeSheet}
                onSaved={(msg) => {
                  closeSheet();
                  flash(msg);
                  router.refresh();
                }}
                onError={(msg) => flash(msg, "error")}
              />
            ) : (
              <ImportSheet
                onClose={closeSheet}
                onImported={(id, title) => {
                  closeSheet();
                  flash(`Imported ${title}`);
                  router.push(`/admin/projects/edit/${id}`);
                  router.refresh();
                }}
                onError={(msg) => flash(msg, "error")}
              />
            )}
          </div>
        ) : null}

        <div
          ref={toastRef}
          role="status"
          aria-live="polite"
          style={{
            position: "absolute",
            right: 18,
            top: 44,
            zIndex: 40,
            display: "none",
            alignItems: "center",
            gap: 10,
            padding: "11px 14px",
            borderRadius: 12,
            background: "rgba(28,29,46,.94)",
            border: "1px solid rgba(255,255,255,.12)",
            boxShadow: "0 20px 50px -20px rgba(0,0,0,.8)",
            fontSize: 13.5,
            maxWidth: "min(420px,90vw)",
          }}
        >
          <span
            aria-hidden
            style={{
              width: 20,
              height: 20,
              borderRadius: "50%",
              background: toast.tone === "error" ? "#ff5f57" : "#3ddc84",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            {toast.tone === "error" ? <CircleAlert size={12} color="#fff" /> : <Check size={11} color="#fff" strokeWidth={3} />}
          </span>
          <span>{toast.text}</span>
        </div>

        <style>{`
          .adm-nav{color:#ecebf3;transition:background-color .15s}
          .adm-nav:hover{background:rgba(255,255,255,.07)}
          .adm-nav[data-active]{background:rgba(255,255,255,.1)}
          .adm-logout{display:flex;align-items:center;gap:11px;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:#ecebf3;font:inherit;font-size:13.5px;text-align:left;cursor:pointer;transition:background-color .15s,color .15s}
          .adm-logout:hover{background:rgba(255,95,87,.14);color:#ff8a82}
          @media (max-width:560px){.adm-hide-sm{display:none}}
        `}</style>
      </div>
    </ConsoleContext.Provider>
  );
}

export type { SectionId };
