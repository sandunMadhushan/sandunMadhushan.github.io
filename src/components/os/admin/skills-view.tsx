"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { SKILL_ICON_CHOICES, SkillTechIcon } from "@/components/skill-tech-icon";
import { sortSkillsLikeWebsite } from "@/lib/skill-auto";
import { useAnimIn, useSyncedState } from "@/components/os/ui";
import { apiJson, useConsole } from "./console-context";
import { SheetFrame } from "./project-sheet";

export type AdminSkill = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  proficiency: number | null;
  icon: string | null;
};

/** Mirrors the public skills groupings. */
const GROUPS: { id: string; eyebrow: string; title: string; categories: string[] }[] = [
  { id: "frontend", eyebrow: "Presentation Layer", title: "Frontend & Languages", categories: ["Frontend", "Languages"] },
  { id: "backend", eyebrow: "Logic", title: "Backend Core", categories: ["Backend"] },
  { id: "mobile", eyebrow: "Native & Mobile", title: "Platforms & devices", categories: ["Mobile"] },
  { id: "data", eyebrow: "Persistence", title: "Database systems", categories: ["Database"] },
  { id: "workflow", eyebrow: "Infrastructure & Workflow", title: "The digital workbench", categories: ["Tools"] },
  { id: "cloud", eyebrow: "Hosting & Cloud Delivery", title: "Deployment platforms", categories: ["Deployment"] },
];

const ALL_CATEGORIES = ["Frontend", "Languages", "Backend", "Mobile", "Database", "Tools", "Deployment"];
const LANGUAGE_NAMES = new Set(["javascript", "typescript", "python", "java", "go", "c++", "c#", "php", "rust", "kotlin", "swift", "dart", "ruby", "c"]);

function categoryForNew(groupCats: string[], name: string) {
  if (groupCats.includes("Languages") && LANGUAGE_NAMES.has(name.trim().toLowerCase())) return "Languages";
  return groupCats[0];
}

function SkillSheet({
  skill,
  onClose,
  onDone,
  onError,
}: {
  skill: AdminSkill;
  onClose: () => void;
  onDone: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [name, setName] = useState(skill.name);
  const [category, setCategory] = useState(skill.category);
  const [description, setDescription] = useState(skill.description ?? "");
  const [icon, setIcon] = useState(skill.icon ?? "");
  const [proficiency, setProficiency] = useState(skill.proficiency ?? 90);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return onError("Skill name is required.");
    setBusy(true);
    try {
      await apiJson(`/api/skills/${skill.id}`, "PATCH", {
        name: name.trim(),
        category,
        description: description.trim() || null,
        icon: icon || null,
        proficiency: Number.isFinite(proficiency) ? Math.max(0, Math.min(100, Math.round(proficiency))) : null,
      });
      onDone("Skill updated");
    } catch (err) {
      setBusy(false);
      onError(err instanceof Error ? err.message : "Could not update skill");
    }
  }

  async function remove() {
    if (!confirm) return setConfirm(true);
    setBusy(true);
    try {
      await apiJson(`/api/skills/${skill.id}`, "DELETE");
      onDone(`Removed ${skill.name}`);
    } catch (err) {
      setBusy(false);
      onError(err instanceof Error ? err.message : "Could not delete skill");
    }
  }

  return (
    <SheetFrame
      title="Edit skill"
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <button type="button" onClick={remove} disabled={busy} className="os-btn os-btn-danger" style={{ padding: "9px 14px" }}>
            {confirm ? "Confirm delete" : "Delete"}
          </button>
          <span style={{ flex: 1 }} />
          <button type="button" onClick={onClose} className="os-btn os-btn-ghost" style={{ padding: "9px 14px" }}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className="os-btn os-btn-primary" style={{ padding: "9px 16px" }}>
            {busy ? "Saving…" : "Save skill"}
          </button>
        </>
      }
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 14, borderRadius: 12, background: "rgba(255,255,255,.04)" }}>
        <span style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(255,255,255,.08)", display: "grid", placeItems: "center" }}>
          <SkillTechIcon name={name || "Skill"} iconKey={icon || null} size={22} />
        </span>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{name || "Skill name"}</span>
      </div>
      <label className="os-field">
        <span className="os-label">Name</span>
        <input className="os-input" value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <label className="os-field">
          <span className="os-label">Category</span>
          <select className="os-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="os-field">
          <span className="os-label">Proficiency (0–100)</span>
          <input className="os-input" type="number" min={0} max={100} value={proficiency} onChange={(e) => setProficiency(Number(e.target.value))} />
        </label>
      </div>
      <label className="os-field">
        <span className="os-label">Icon</span>
        <select className="os-input" value={icon} onChange={(e) => setIcon(e.target.value)}>
          <option value="">Auto (from name)</option>
          {SKILL_ICON_CHOICES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="os-field">
        <span className="os-label">Description</span>
        <textarea className="os-input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Leave empty for the automatic one-liner" />
      </label>
    </SheetFrame>
  );
}

export function SkillsView({ skills }: { skills: AdminSkill[] }) {
  const router = useRouter();
  const { q, flash } = useConsole();
  const ref = useRef<HTMLDivElement>(null);
  useAnimIn(ref);
  const [items, setItems] = useSyncedState(skills);
  const [pendingRemove, setPendingRemove] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminSkill | null>(null);
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingRemove) return;
    const t = window.setTimeout(() => setPendingRemove(null), 3000);
    return () => window.clearTimeout(t);
  }, [pendingRemove]);

  const query = q.trim().toLowerCase();
  const groups = useMemo(
    () =>
      GROUPS.map((g) => {
        const all = sortSkillsLikeWebsite(items.filter((s) => g.categories.includes(s.category)));
        return { ...g, count: all.length, items: all.filter((s) => !query || s.name.toLowerCase().includes(query)) };
      }),
    [items, query],
  );

  async function remove(s: AdminSkill) {
    if (pendingRemove !== s.id) return setPendingRemove(s.id);
    setPendingRemove(null);
    const prev = items;
    setItems((list) => list.filter((x) => x.id !== s.id));
    try {
      await apiJson(`/api/skills/${s.id}`, "DELETE");
      flash(`Removed ${s.name}`);
      router.refresh();
    } catch (e) {
      setItems(prev);
      flash(e instanceof Error ? e.message : "Could not remove skill", "error");
    }
  }

  async function add(e: React.FormEvent<HTMLFormElement>, g: (typeof GROUPS)[number]) {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.elements.namedItem("skill") as HTMLInputElement;
    const name = input.value.trim();
    if (!name) return;
    if (items.some((s) => g.categories.includes(s.category) && s.name.toLowerCase() === name.toLowerCase())) {
      flash(`${name} is already listed`, "error");
      return;
    }
    setAdding(g.id);
    try {
      const created = await apiJson<AdminSkill>("/api/skills", "POST", { name, category: categoryForNew(g.categories, name) });
      setItems((list) => [...list, created]);
      form.reset();
      flash(`Added ${name}`);
      router.refresh();
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not add skill", "error");
    } finally {
      setAdding(null);
    }
  }

  return (
    <div
      ref={ref}
      style={{
        padding: "clamp(14px,2vw,22px) clamp(14px,2.4vw,28px)",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,320px),1fr))",
        gap: 12,
        alignItems: "start",
      }}
    >
      {groups.map((g) => (
        <div key={g.id} data-in="" className="os-card" style={{ display: "flex", flexDirection: "column", gap: 14, padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span className="os-eyebrow" style={{ fontSize: 10.5 }}>
                {g.eyebrow}
              </span>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{g.title}</span>
            </div>
            <span className="os-mono" style={{ fontSize: 11.5, color: "var(--os-ink-5)" }}>
              {g.count}
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, minHeight: 30 }}>
            {g.items.length === 0 ? (
              <span style={{ fontSize: 12.5, color: "var(--os-ink-5)" }}>{query ? "No matches" : "Nothing here yet"}</span>
            ) : (
              g.items.map((s) => {
                const armed = pendingRemove === s.id;
                return (
                  <span
                    key={s.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "2px 4px 2px 4px",
                      borderRadius: 999,
                      background: armed ? "rgba(255,95,87,.18)" : "rgba(255,255,255,.07)",
                      border: `1px solid ${armed ? "rgba(255,95,87,.4)" : "rgba(255,255,255,.08)"}`,
                      fontSize: 13,
                      transition: "background-color .15s,border-color .15s",
                    }}
                  >
                    <button type="button" onClick={() => setEditing(s)} className="adm-chip" title="Edit details">
                      {s.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(s)}
                      aria-label={armed ? `Confirm removing ${s.name}` : `Remove ${s.name}`}
                      title={armed ? "Click again to remove" : "Remove"}
                      className="adm-chip-x"
                      data-armed={armed || undefined}
                    >
                      {armed ? <span style={{ fontSize: 11, padding: "0 4px" }}>Remove</span> : <X size={10} aria-hidden />}
                    </button>
                  </span>
                );
              })
            )}
          </div>
          <form onSubmit={(e) => add(e, g)} style={{ display: "flex", gap: 6 }}>
            <input name="skill" placeholder="Add skill…" aria-label={`Add skill to ${g.title}`} className="os-input os-input-sm" autoComplete="off" />
            <button
              type="submit"
              aria-label="Add"
              disabled={adding === g.id}
              className="adm-add"
            >
              <Plus size={13} aria-hidden />
            </button>
          </form>
        </div>
      ))}

      {editing ? (
        <div
          onClick={() => setEditing(null)}
          style={{ position: "fixed", inset: 0, zIndex: 30, background: "rgba(6,6,14,.45)", backdropFilter: "blur(3px)", WebkitBackdropFilter: "blur(3px)" }}
        >
          <SkillSheet
            skill={editing}
            onClose={() => setEditing(null)}
            onDone={(msg) => {
              setEditing(null);
              flash(msg);
              router.refresh();
            }}
            onError={(msg) => flash(msg, "error")}
          />
        </div>
      ) : null}

      <style>{`
        .adm-chip{border:0;background:transparent;color:#ecebf3;font:inherit;font-size:13px;padding:3px 4px 3px 8px;border-radius:999px;cursor:pointer}
        .adm-chip:hover{color:#b9beff}
        .adm-chip-x{min-width:18px;height:18px;border:0;border-radius:999px;background:transparent;color:#cfcee0;cursor:pointer;display:grid;place-items:center;transition:background-color .15s}
        .adm-chip-x:hover{background:rgba(255,95,87,.3)}
        .adm-chip-x[data-armed]{background:#ff5f57;color:#fff}
        .adm-add{width:34px;flex-shrink:0;border:0;border-radius:8px;background:rgba(91,99,230,.35);color:#fff;cursor:pointer;display:grid;place-items:center;transition:background-color .15s}
        .adm-add:hover:not(:disabled){background:#5b63e6}
        .adm-add:disabled{opacity:.5;cursor:progress}
      `}</style>
    </div>
  );
}
