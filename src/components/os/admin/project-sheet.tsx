"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { SquarePen, X } from "lucide-react";
import { parseProjectCategories } from "@/lib/project-categories";
import { Switch } from "@/components/os/ui";
import { apiJson, type AdminProjectRow } from "./console-context";

export const PROJECT_CATEGORY_CHOICES = ["Web", "FinTech", "AI", "Tools", "Desktop", "Mobile"];

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Right-hand sheet shell shared by the quick editor and the GitHub importer. */
export function SheetFrame({
  title,
  onClose,
  onSubmit,
  footer,
  children,
}: {
  title: string;
  onClose: () => void;
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (ref.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.fromTo(ref.current, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: "expo.out" });
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <form
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => e.stopPropagation()}
      onSubmit={onSubmit ?? ((e) => e.preventDefault())}
      style={{
        position: "absolute",
        top: 46,
        right: "max(12px,2vw)",
        bottom: "max(12px,2vw)",
        width: "min(480px,94vw)",
        display: "flex",
        flexDirection: "column",
        borderRadius: 16,
        background: "rgba(26,27,42,.94)",
        backdropFilter: "blur(30px)",
        WebkitBackdropFilter: "blur(30px)",
        border: "1px solid rgba(255,255,255,.12)",
        boxShadow: "0 40px 100px -30px rgba(0,0,0,.85)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 20px",
          borderBottom: "1px solid rgba(255,255,255,.07)",
        }}
      >
        <span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span>
        <button type="button" onClick={onClose} aria-label="Close" className="os-icon-btn" style={{ width: 28, height: 28, borderRadius: 7, background: "rgba(255,255,255,.06)" }}>
          <X size={13} aria-hidden />
        </button>
      </div>
      <div style={{ flex: 1, overflow: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>{children}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 20px", borderTop: "1px solid rgba(255,255,255,.07)" }}>{footer}</div>
    </form>
  );
}

export function ProjectSheet({
  project,
  onClose,
  onSaved,
  onError,
}: {
  project: AdminProjectRow;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [title, setTitle] = useState(project.title);
  const [slug, setSlug] = useState(project.slug);
  const [description, setDescription] = useState(project.description);
  const [cats, setCats] = useState<string[]>(() => parseProjectCategories(project.category));
  const [tech, setTech] = useState(project.technologies.join(", "));
  const [published, setPublished] = useState(project.published);
  const [featured, setFeatured] = useState(project.featured);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const choices = Array.from(new Set([...PROJECT_CATEGORY_CHOICES, ...parseProjectCategories(project.category)]));

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const technologies = tech
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const s = slug.trim().toLowerCase();
    if (!title.trim()) return onError("Title is required.");
    if (!SLUG_RE.test(s)) return onError("Slug: lowercase letters, numbers and hyphens only.");
    if (!description.trim()) return onError("Description is required.");
    if (technologies.length === 0) return onError("Add at least one technology.");
    setBusy(true);
    try {
      await apiJson(`/api/projects/${project.id}`, "PATCH", {
        title: title.trim(),
        slug: s,
        description: description.trim(),
        categories: cats.length ? cats : ["Web"],
        technologies,
        published,
        featured,
      });
      onSaved("Project updated");
    } catch (err) {
      setBusy(false);
      onError(err instanceof Error ? err.message : "Save failed");
    }
  }

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    setBusy(true);
    try {
      await apiJson(`/api/projects/${project.id}`, "DELETE");
      onSaved("Project deleted");
    } catch (err) {
      setBusy(false);
      onError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <SheetFrame
      title="Edit project"
      onClose={onClose}
      onSubmit={save}
      footer={
        <>
          <button type="button" onClick={remove} disabled={busy} className="os-btn os-btn-danger" style={{ padding: "9px 14px" }}>
            {confirmDelete ? "Confirm delete" : "Delete"}
          </button>
          <span style={{ flex: 1 }} />
          <button type="button" onClick={onClose} className="os-btn os-btn-ghost" style={{ padding: "9px 14px" }}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className="os-btn os-btn-primary" style={{ padding: "9px 16px" }}>
            {busy ? "Saving…" : "Save project"}
          </button>
        </>
      }
    >
      <label className="os-field">
        <span className="os-label">Title</span>
        <input className="os-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label className="os-field">
        <span className="os-label">Slug</span>
        <input
          className="os-input os-mono"
          style={{ fontSize: 13, color: "var(--os-ink-2)" }}
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          spellCheck={false}
        />
      </label>
      <label className="os-field">
        <span className="os-label">Description</span>
        <textarea className="os-input" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <div className="os-field">
        <span className="os-label">Categories</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {choices.map((c) => {
            const on = cats.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => setCats((prev) => (on ? prev.filter((x) => x !== c) : [...prev, c]))}
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  border: `1px solid ${on ? "#5b63e6" : "rgba(255,255,255,.14)"}`,
                  background: on ? "rgba(91,99,230,.35)" : "transparent",
                  color: "#ecebf3",
                  font: "inherit",
                  fontSize: 12.5,
                  cursor: "pointer",
                }}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>
      <label className="os-field">
        <span className="os-label">Tech stack (comma separated)</span>
        <input className="os-input" style={{ fontSize: 13.5 }} value={tech} onChange={(e) => setTech(e.target.value)} />
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {(
          [
            ["Published", published, () => setPublished((v) => !v)],
            ["Featured", featured, () => setFeatured((v) => !v)],
          ] as const
        ).map(([label, on, toggle]) => (
          <div
            key={label}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 14px",
              borderRadius: 10,
              background: "rgba(255,255,255,.05)",
              fontSize: 13.5,
            }}
          >
            {label}
            <Switch on={on} onToggle={toggle} label={label} small />
          </div>
        ))}
      </div>
      <Link
        href={`/admin/projects/edit/${project.id}`}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "12px 14px",
          borderRadius: 10,
          border: "1px dashed rgba(255,255,255,.16)",
          fontSize: 13,
          color: "var(--os-ink-2)",
        }}
      >
        <SquarePen size={15} aria-hidden style={{ opacity: 0.8 }} />
        <span style={{ flex: 1 }}>Images, links and case study live in the full editor</span>
        <span style={{ color: "var(--os-accent-ink)" }}>Open →</span>
      </Link>
    </SheetFrame>
  );
}
