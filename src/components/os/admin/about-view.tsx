"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Switch, useAnimIn, useSyncedState } from "@/components/os/ui";
import { apiJson, useConsole } from "./console-context";

export type AboutQuick = {
  headline: string;
  tagline: string;
  bio: string;
  location: string;
  role: string;
  openToWork: boolean;
};

export function AboutView({
  initial,
  stats,
  advanced,
}: {
  initial: AboutQuick;
  /** Current raw `About.stats`, merged on save so other keys survive. */
  stats: Record<string, unknown>;
  advanced: React.ReactNode;
}) {
  const router = useRouter();
  const { flash } = useConsole();
  const ref = useRef<HTMLDivElement>(null);
  useAnimIn(ref);
  const [about, setAbout] = useSyncedState(initial);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const set = (k: keyof AboutQuick) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    setAbout((a) => ({ ...a, [k]: v }));
    setSaved(false);
  };

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const paragraphs = about.bio
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    setBusy(true);
    try {
      await apiJson("/api/about", "PATCH", {
        content: paragraphs.join(" "),
        stats: {
          ...stats,
          aboutHeadline: about.headline.trim(),
          heroTagline: about.tagline.trim(),
          aboutIntro: paragraphs,
          location: about.location.trim(),
          role: about.role.trim(),
          openToWork: about.openToWork,
        },
      });
      setSaved(true);
      flash("About page saved");
      router.refresh();
    } catch (err) {
      flash(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={ref} style={{ padding: "clamp(14px,2vw,22px) clamp(14px,2.4vw,28px)", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,360px),1fr))", gap: 16, alignItems: "start" }}>
        <form data-in="" onSubmit={save} className="os-card" style={{ display: "flex", flexDirection: "column", gap: 16, padding: 20 }}>
          <label className="os-field">
            <span className="os-label">Headline</span>
            <input className="os-input" value={about.headline} onChange={set("headline")} />
          </label>
          <label className="os-field">
            <span className="os-label">Tagline</span>
            <textarea className="os-input" rows={2} value={about.tagline} onChange={set("tagline")} />
          </label>
          <label className="os-field">
            <span className="os-label">Bio</span>
            <textarea className="os-input" rows={9} value={about.bio} onChange={set("bio")} />
            <span style={{ fontSize: 12, color: "var(--os-ink-5)" }}>Leave a blank line between paragraphs.</span>
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
            <label className="os-field">
              <span className="os-label">Location</span>
              <input className="os-input" value={about.location} onChange={set("location")} />
            </label>
            <label className="os-field">
              <span className="os-label">Role</span>
              <input className="os-input" value={about.role} onChange={set("role")} />
            </label>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "12px 14px",
              borderRadius: 10,
              background: "rgba(255,255,255,.04)",
            }}
          >
            <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span style={{ fontSize: 13.5, fontWeight: 500 }}>Open to internships</span>
              <span style={{ fontSize: 12, color: "var(--os-ink-4)" }}>Shows the green status in the menu bar</span>
            </span>
            <Switch
              on={about.openToWork}
              onToggle={() => {
                setAbout((a) => ({ ...a, openToWork: !a.openToWork }));
                setSaved(false);
              }}
              label="Open to internships"
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="submit" disabled={busy} className="os-btn os-btn-primary" style={{ padding: "10px 18px", fontSize: 13.5 }}>
              {busy ? "Saving…" : saved ? "Saved ✓" : "Save changes"}
            </button>
          </div>
        </form>

        <div
          data-in=""
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            padding: 22,
            borderRadius: 14,
            background: "linear-gradient(160deg,rgba(91,99,230,.22),rgba(255,255,255,.03))",
            border: "1px solid rgba(255,255,255,.08)",
            position: "sticky",
            top: 0,
          }}
        >
          <span className="os-eyebrow" style={{ fontSize: 10.5, color: "var(--os-accent-ink)" }}>
            Live preview — About.app
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "var(--os-ink-2)" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: about.openToWork ? "#3ddc84" : "#6d6c84" }} />
            {about.openToWork ? "Open to internships" : "Not available"} · {about.location}
          </span>
          <h2 style={{ margin: 0, fontSize: 30, fontWeight: 600, lineHeight: 1.05, letterSpacing: "-0.035em", textWrap: "balance" }}>{about.headline}</h2>
          <span style={{ fontSize: 13, color: "var(--os-accent-ink)" }}>{about.role}</span>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--os-ink-2)", textWrap: "pretty" }}>{about.tagline}</p>
          {about.bio
            .split(/\n\s*\n/)
            .filter((p) => p.trim())
            .map((p, i) => (
              <p key={i} style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--os-ink-3)", textWrap: "pretty" }}>
                {p}
              </p>
            ))}
        </div>
      </div>

      <div data-in="" className="os-card" style={{ overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="os-row-btn"
          style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 18px", borderBottom: showAdvanced ? undefined : 0 }}
        >
          <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
            <span style={{ fontSize: 13.5, fontWeight: 600 }}>Advanced</span>
            <span style={{ fontSize: 12.5, color: "var(--os-ink-4)" }}>Featured slots, timeline, stat cards and the raw stats JSON</span>
          </span>
          <ChevronDown size={16} aria-hidden style={{ transform: showAdvanced ? "rotate(180deg)" : undefined, transition: "transform .2s" }} />
        </button>
        {showAdvanced ? (
          <div className="os-legacy" style={{ padding: "clamp(14px,2vw,22px)" }}>
            {advanced}
          </div>
        ) : null}
      </div>
    </div>
  );
}
