"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { SOCIAL_PLATFORM_OPTIONS } from "@/lib/social-platforms";
import { SocialBrandGlyph } from "@/components/public/social-brand-glyph";
import { useAnimIn, useSyncedState } from "@/components/os/ui";
import { apiJson, useConsole } from "./console-context";

export type AdminSocial = { id: string; platform: string; url: string; sortOrder: number };

const DEFAULT_PLATFORMS = new Set(["github", "linkedin", "facebook", "blog"]);

export function SocialView({ links }: { links: AdminSocial[] }) {
  const router = useRouter();
  const { flash } = useConsole();
  const ref = useRef<HTMLDivElement>(null);
  useAnimIn(ref);
  const [rows, setRows] = useSyncedState(links);
  const [armed, setArmed] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ platform: string; url: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const used = new Set(rows.map((r) => r.platform));
  const free = SOCIAL_PLATFORM_OPTIONS.filter((o) => !used.has(o.id));

  async function patch(id: string, body: Partial<AdminSocial>, msg = "Saved") {
    try {
      await apiJson(`/api/social-links/${id}`, "PATCH", body);
      flash(msg);
      router.refresh();
      return true;
    } catch (e) {
      flash(e instanceof Error ? e.message : "Save failed", "error");
      setRows(links);
      return false;
    }
  }

  async function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    const a = rows[i];
    const b = rows[j];
    if (!a || !b || busy) return;
    setBusy(true);
    const next = rows.slice();
    [next[i], next[j]] = [b, a];
    setRows(next);
    // Normalise to index order so equal sortOrder values can't stall a swap.
    try {
      await Promise.all(next.map((r, idx) => (r.sortOrder === idx ? null : apiJson(`/api/social-links/${r.id}`, "PATCH", { sortOrder: idx }))));
      flash("Order updated");
      router.refresh();
    } catch (e) {
      setRows(links);
      flash(e instanceof Error ? e.message : "Could not reorder", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(r: AdminSocial) {
    if (armed !== r.id) {
      setArmed(r.id);
      window.setTimeout(() => setArmed((cur) => (cur === r.id ? null : cur)), 3000);
      return;
    }
    setArmed(null);
    try {
      await apiJson(`/api/social-links/${r.id}`, "DELETE");
      setRows((list) => list.filter((x) => x.id !== r.id));
      flash(DEFAULT_PLATFORMS.has(r.platform) ? "Removed — core links are restored with their default URL" : "Link removed");
      router.refresh();
    } catch (e) {
      flash(e instanceof Error ? e.message : "Could not remove link", "error");
    }
  }

  async function addDraft(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    try {
      const created = await apiJson<AdminSocial>("/api/social-links", "POST", draft);
      setRows((list) => [...list, created]);
      setDraft(null);
      flash("Link added");
      router.refresh();
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not add link", "error");
    } finally {
      setBusy(false);
    }
  }

  const rowStyle = {
    display: "grid",
    gridTemplateColumns: "20px minmax(110px,1fr) minmax(0,2fr) auto",
    alignItems: "center",
    gap: 10,
    padding: "10px 12px",
  } as const;

  return (
    <div ref={ref} style={{ padding: "clamp(14px,2vw,22px) clamp(14px,2.4vw,28px)", display: "flex", flexDirection: "column", gap: 12, maxWidth: 860 }}>
      <p data-in="" style={{ margin: 0, fontSize: 13.5, color: "var(--os-ink-3)" }}>
        Links shown on Contact, the dock, and the footer. Order matters. Changes save when you leave a field.
      </p>

      {rows.map((r, i) => (
        <div key={r.id} data-in="" className="os-card adm-srow" style={{ ...rowStyle, borderRadius: 12 }}>
          <span style={{ display: "grid", placeItems: "center", opacity: 0.6 }}>
            <SocialBrandGlyph platform={r.platform} className="size-4" />
          </span>
          <select
            aria-label="Platform"
            className="os-input os-input-sm"
            value={r.platform}
            onChange={(e) => {
              const platform = e.target.value;
              setRows((list) => list.map((x) => (x.id === r.id ? { ...x, platform } : x)));
              void patch(r.id, { platform });
            }}
          >
            {SOCIAL_PLATFORM_OPTIONS.filter((o) => o.id === r.platform || !used.has(o.id)).map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <input
            aria-label="URL"
            className="os-input os-input-sm os-mono"
            style={{ fontSize: 12.5, color: "var(--os-ink-2)" }}
            value={r.url}
            spellCheck={false}
            onChange={(e) => {
              const url = e.target.value;
              setRows((list) => list.map((x) => (x.id === r.id ? { ...x, url } : x)));
            }}
            onBlur={(e) => {
              const orig = links.find((l) => l.id === r.id);
              if (orig && orig.url !== e.target.value.trim()) void patch(r.id, { url: e.target.value.trim() }, "Link saved");
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
          />
          <div style={{ display: "flex", gap: 2 }}>
            <button type="button" className="os-icon-btn" style={{ width: 28, height: 28 }} aria-label="Move up" disabled={i === 0 || busy} onClick={() => move(i, -1)}>
              <ArrowUp size={13} aria-hidden />
            </button>
            <button
              type="button"
              className="os-icon-btn"
              style={{ width: 28, height: 28 }}
              aria-label="Move down"
              disabled={i === rows.length - 1 || busy}
              onClick={() => move(i, 1)}
            >
              <ArrowDown size={13} aria-hidden />
            </button>
            <button
              type="button"
              className="os-icon-btn os-icon-btn-danger"
              style={{ width: armed === r.id ? "auto" : 28, height: 28, padding: armed === r.id ? "0 8px" : 0, background: armed === r.id ? "#ff5f57" : undefined, color: armed === r.id ? "#fff" : undefined }}
              aria-label={armed === r.id ? "Confirm delete" : "Delete"}
              onClick={() => remove(r)}
            >
              {armed === r.id ? <span style={{ fontSize: 11.5 }}>Delete?</span> : <Trash2 size={13} aria-hidden />}
            </button>
          </div>
        </div>
      ))}

      {draft ? (
        <form onSubmit={addDraft} className="os-card" style={{ ...rowStyle, borderRadius: 12, borderStyle: "dashed" }}>
          <span style={{ display: "grid", placeItems: "center", opacity: 0.6 }}>
            <SocialBrandGlyph platform={draft.platform} className="size-4" />
          </span>
          <select aria-label="Platform" className="os-input os-input-sm" value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })}>
            {free.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <input
            aria-label="URL"
            autoFocus
            className="os-input os-input-sm os-mono"
            style={{ fontSize: 12.5 }}
            placeholder="https://"
            value={draft.url}
            onChange={(e) => setDraft({ ...draft, url: e.target.value })}
          />
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="os-btn os-btn-ghost" style={{ padding: "6px 10px", fontSize: 12.5 }} onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button type="submit" disabled={busy || !draft.url.trim()} className="os-btn os-btn-primary" style={{ padding: "6px 12px", fontSize: 12.5 }}>
              Add
            </button>
          </div>
        </form>
      ) : free.length ? (
        <button
          type="button"
          data-in=""
          onClick={() => setDraft({ platform: free[0].id, url: "" })}
          className="os-btn"
          style={{ alignSelf: "flex-start", padding: "9px 14px", border: "1px dashed rgba(255,255,255,.2)", borderRadius: 10, background: "transparent", color: "var(--os-ink)" }}
        >
          <Plus size={13} aria-hidden />
          Add link
        </button>
      ) : null}
      <style>{`.adm-srow .os-icon-btn:disabled{opacity:.25;cursor:default;background:transparent}`}</style>
    </div>
  );
}
