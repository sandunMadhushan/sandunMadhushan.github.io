"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronRight, Download, FolderKanban, Inbox, PenLine, Plus, Sparkles, Star } from "lucide-react";
import { IconTile, OS_GRADS, avatarGrad, initialsOf, shortWhen, useAnimIn } from "@/components/os/ui";
import { useConsole, type AdminProjectRow } from "./console-context";

export type DashMessage = { id: string; name: string; subject: string | null; message: string; read: boolean; createdAt: string };

export function projectState(p: { published: boolean; featured: boolean }) {
  return !p.published ? "Draft" : p.featured ? "Featured" : "Published";
}
export const STATE_STYLE: Record<string, { bg: string; ink: string }> = {
  Draft: { bg: "rgba(255,255,255,.08)", ink: "#a9a8bd" },
  Featured: { bg: "rgba(240,180,76,.18)", ink: "#ffd789" },
  Published: { bg: "rgba(61,220,132,.14)", ink: "#7ff0b0" },
};

export function DashboardView({
  projects,
  messages,
  messageTotal,
  unread,
  skillCount,
  skillGroups,
}: {
  projects: AdminProjectRow[];
  messages: DashMessage[];
  messageTotal: number;
  unread: number;
  skillCount: number;
  skillGroups: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useAnimIn(ref);
  const { openEdit, openImport } = useConsole();

  const live = projects.filter((p) => p.published).length;
  const featured = projects.filter((p) => p.featured).length;
  const hr = new Date().getHours();
  const greeting = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";

  const stats = [
    { label: "Projects", value: projects.length, note: `${live} live · ${projects.length - live} draft`, icon: FolderKanban, grad: OS_GRADS.amber },
    { label: "Messages", value: messageTotal, note: `${unread} unread`, icon: Inbox, grad: OS_GRADS.coral },
    { label: "Featured", value: featured, note: "On the home index", icon: Star, grad: OS_GRADS.violet },
    { label: "Skills", value: skillCount, note: `${skillGroups} categories`, icon: Sparkles, grad: OS_GRADS.green },
  ];

  const quick: { label: string; icon: typeof Plus; grad: string; href?: string; onClick?: () => void }[] = [
    { label: "Add new project", icon: Plus, grad: OS_GRADS.indigo, href: "/admin/projects/new" },
    { label: "Import from GitHub", icon: Download, grad: OS_GRADS.graphite, onClick: openImport },
    { label: "Update about bio", icon: PenLine, grad: OS_GRADS.blue, href: "/admin/about" },
    { label: "Manage skills", icon: Sparkles, grad: OS_GRADS.green, href: "/admin/skills" },
  ];

  return (
    <div ref={ref} style={{ padding: "clamp(16px,2.4vw,28px)", display: "flex", flexDirection: "column", gap: 22 }}>
      <div data-in="" style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="os-eyebrow" style={{ fontSize: 11.5 }}>
            System overview
          </span>
          <h2 suppressHydrationWarning style={{ margin: 0, fontSize: "clamp(28px,3.4vw,42px)", fontWeight: 600, letterSpacing: "-0.035em" }}>
            {greeting}, Sandun.
          </h2>
        </div>
        <span
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 12px",
            borderRadius: 999,
            background: "rgba(61,220,132,.12)",
            color: "#7ff0b0",
            fontSize: 12.5,
          }}
        >
          <span className="os-pulse" style={{ width: 7, height: 7, borderRadius: "50%", background: "#3ddc84" }} />
          Site live · database-driven
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>
        {stats.map((s) => (
          <div key={s.label} data-in="" className="os-card" style={{ display: "flex", flexDirection: "column", gap: 10, padding: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, color: "var(--os-ink-3)" }}>{s.label}</span>
              <IconTile icon={s.icon} grad={s.grad} size={28} radius={8} glyph={14} />
            </div>
            <span
              data-count={s.value}
              style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.04em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}
            >
              {s.value}
            </span>
            <span style={{ fontSize: 12.5, color: "var(--os-accent-ink)" }}>{s.note}</span>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 12, alignItems: "start" }}>
        <div data-in="" className="os-card" style={{ overflow: "hidden" }}>
          <div className="os-card-head">Quick actions</div>
          {quick.map((a) => {
            const inner = (
              <>
                <IconTile icon={a.icon} grad={a.grad} size={28} radius={8} glyph={14} />
                <span style={{ flex: 1 }}>{a.label}</span>
                <ChevronRight size={14} aria-hidden style={{ opacity: 0.5 }} />
              </>
            );
            const style = { display: "flex", alignItems: "center", gap: 12, padding: "12px 18px", fontSize: 13.5 } as const;
            return a.href ? (
              <Link key={a.label} href={a.href} className="os-row-btn" style={style}>
                {inner}
              </Link>
            ) : (
              <button key={a.label} type="button" onClick={a.onClick} className="os-row-btn" style={style}>
                {inner}
              </button>
            );
          })}
          <p style={{ margin: 0, padding: "14px 18px", fontSize: 12.5, lineHeight: 1.55, color: "var(--os-ink-4)" }}>
            Keep descriptions sharp, refresh featured work seasonally, and route messages from the inbox into your workflow.
          </p>
        </div>

        <div data-in="" className="os-card adm-span-2" style={{ minWidth: 0, overflow: "hidden" }}>
          <div className="os-card-head">
            <span>Recent projects</span>
            <Link href="/admin/projects" className="os-btn-link">
              View all
            </Link>
          </div>
          {projects.length === 0 ? (
            <p style={{ margin: 0, padding: 28, textAlign: "center", fontSize: 13, color: "var(--os-ink-4)" }}>No projects yet.</p>
          ) : (
            projects.slice(0, 5).map((p, i) => {
              const st = projectState(p);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openEdit(p)}
                  className="os-row-btn"
                  style={{ display: "grid", gridTemplateColumns: "28px minmax(0,1fr) auto", alignItems: "center", gap: 12, padding: "12px 18px" }}
                >
                  <span className="os-mono" style={{ fontSize: 11.5, color: "var(--os-ink-5)" }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
                    <span style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.title}</span>
                    <span style={{ fontSize: 12.5, color: "var(--os-ink-4)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {p.description}
                    </span>
                  </span>
                  <span className="os-pill" style={{ background: STATE_STYLE[st].bg, color: STATE_STYLE[st].ink }}>
                    {st}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div data-in="" className="os-card" style={{ overflow: "hidden" }}>
        <div className="os-card-head">
          <span>Latest messages</span>
          <Link href="/admin/messages" className="os-btn-link">
            Open inbox
          </Link>
        </div>
        {messages.length === 0 ? (
          <p style={{ margin: 0, padding: 28, textAlign: "center", fontSize: 13, color: "var(--os-ink-4)" }}>Inbox zero.</p>
        ) : (
          messages.map((m) => (
            <Link
              key={m.id}
              href={`/admin/messages?m=${m.id}`}
              className="os-row-btn"
              style={{ display: "grid", gridTemplateColumns: "34px minmax(0,1fr) auto", alignItems: "center", gap: 12, padding: "12px 18px" }}
            >
              <span
                aria-hidden
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 12.5,
                  fontWeight: 600,
                  background: avatarGrad(m.id),
                }}
              >
                {initialsOf(m.name)}
              </span>
              <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span style={{ fontSize: 13.5, fontWeight: m.read ? 400 : 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {m.name} — {m.subject || "No subject"}
                </span>
                <span style={{ fontSize: 12.5, color: "var(--os-ink-4)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.message}</span>
              </span>
              <span className="os-mono" suppressHydrationWarning style={{ fontSize: 11, color: "var(--os-ink-4)" }}>
                {shortWhen(m.createdAt)}
              </span>
            </Link>
          ))
        )}
      </div>
      <style>{`@media (min-width:980px){.adm-span-2{grid-column:span 2}}`}</style>
    </div>
  );
}
