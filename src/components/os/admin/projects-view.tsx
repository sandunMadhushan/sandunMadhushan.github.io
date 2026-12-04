"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, GripVertical, Pencil, Star } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { parseProjectCategories } from "@/lib/project-categories";
import { Switch, useAnimIn, useSyncedState } from "@/components/os/ui";
import { apiJson, useConsole, type AdminProjectRow } from "./console-context";

const FILTERS = ["All", "Published", "Draft", "Featured"] as const;
type Filter = (typeof FILTERS)[number];
const MATCH: Record<Filter, (p: AdminProjectRow) => boolean> = {
  All: () => true,
  Published: (p) => p.published,
  Draft: (p) => !p.published,
  Featured: (p) => p.featured,
};

const COLS = "minmax(0,2.4fr) minmax(0,1.2fr) 92px 70px 84px";

function Row({
  p,
  dragEnabled,
  onTogglePub,
  onToggleFeat,
  onEdit,
}: {
  p: AdminProjectRow;
  dragEnabled: boolean;
  onTogglePub: () => void;
  onToggleFeat: () => void;
  onEdit: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: p.id, disabled: !dragEnabled });
  return (
    <div
      ref={setNodeRef}
      data-row=""
      className="adm-prow"
      style={{
        display: "grid",
        gridTemplateColumns: COLS,
        gap: 12,
        alignItems: "center",
        padding: "12px 18px",
        borderBottom: "1px solid rgba(255,255,255,.05)",
        transform: CSS.Transform.toString(transform),
        transition,
        position: "relative",
        zIndex: isDragging ? 2 : undefined,
        background: isDragging ? "rgba(40,41,62,.96)" : undefined,
        boxShadow: isDragging ? "0 20px 40px -20px rgba(0,0,0,.8)" : undefined,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
        <button
          type="button"
          className="adm-grip"
          aria-label={dragEnabled ? `Drag to reorder ${p.title}` : "Show all projects without a search to reorder"}
          title={dragEnabled ? "Drag to reorder" : "Clear filters to reorder"}
          disabled={!dragEnabled}
          {...attributes}
          {...(dragEnabled ? listeners : {})}
        >
          <GripVertical size={14} aria-hidden />
        </button>
        <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
          <span style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.title}</span>
          <span className="os-mono" style={{ fontSize: 11, color: "var(--os-ink-5)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            /{p.slug} · {p.technologies.length} tech
          </span>
        </div>
      </div>
      <span style={{ fontSize: 12.5, color: "var(--os-ink-3)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {parseProjectCategories(p.category).join(" · ")}
      </span>
      <span>
        <Switch on={p.published} onToggle={onTogglePub} label={`Published: ${p.title}`} />
      </span>
      <button
        type="button"
        onClick={onToggleFeat}
        aria-label={p.featured ? `Unfeature ${p.title}` : `Feature ${p.title}`}
        aria-pressed={p.featured}
        className="os-icon-btn"
      >
        <Star
          size={16}
          aria-hidden
          color={p.featured ? "#ffd789" : "#ffffff"}
          fill={p.featured ? "#ffd789" : "none"}
          style={{ opacity: p.featured ? 1 : 0.3, filter: p.featured ? "drop-shadow(0 0 6px rgba(255,215,137,.8))" : "none" }}
        />
      </button>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        <button type="button" onClick={onEdit} aria-label={`Edit ${p.title}`} title="Edit" className="os-icon-btn">
          <Pencil size={14} aria-hidden />
        </button>
        <a
          href={`/projects/${p.slug}${p.published ? "" : "?preview=1"}`}
          target="_blank"
          rel="noopener"
          aria-label={`Preview ${p.title}`}
          title="Preview"
          className="os-icon-btn"
        >
          <Eye size={14} aria-hidden />
        </a>
      </div>
    </div>
  );
}

export function ProjectsView({ projects }: { projects: AdminProjectRow[] }) {
  const router = useRouter();
  const { q, flash, openEdit, openImport } = useConsole();
  const ref = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [items, setItems] = useSyncedState(projects);
  useAnimIn(ref, filter);

  const query = q.trim().toLowerCase();
  const rows = useMemo(
    () =>
      items
        .filter(MATCH[filter])
        .filter((p) => !query || `${p.title} ${p.category} ${p.technologies.join(" ")}`.toLowerCase().includes(query)),
    [items, filter, query],
  );
  const dragEnabled = filter === "All" && !query;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function patch(p: AdminProjectRow, body: Partial<AdminProjectRow>, msg: string) {
    const prev = items;
    setItems((list) => list.map((x) => (x.id === p.id ? { ...x, ...body } : x)));
    try {
      await apiJson(`/api/projects/${p.id}`, "PATCH", body);
      flash(msg);
      router.refresh();
    } catch (e) {
      setItems(prev);
      flash(e instanceof Error ? e.message : "Update failed", "error");
    }
  }

  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((x) => x.id === active.id);
    const to = items.findIndex((x) => x.id === over.id);
    if (from < 0 || to < 0) return;
    const prev = items;
    const next = arrayMove(items, from, to);
    setItems(next);
    try {
      await apiJson("/api/projects/reorder-sort", "POST", { orderedIds: next.map((p) => p.id) });
      flash("Order updated");
      router.refresh();
    } catch (err) {
      setItems(prev);
      flash(err instanceof Error ? err.message : "Could not save order", "error");
    }
  }

  return (
    <div ref={ref} style={{ padding: "clamp(14px,2vw,22px) clamp(14px,2.4vw,28px)", display: "flex", flexDirection: "column", gap: 16 }}>
      <div data-in="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div className="os-segmented" role="group" aria-label="Filter projects">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f} <span style={{ opacity: 0.5 }}>{items.filter(MATCH[f]).length}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={openImport} className="os-btn os-btn-ghost">
          <SiGithub size={13} aria-hidden />
          Import from GitHub
        </button>
      </div>

      <div data-in="" className="adm-table" style={{ borderRadius: 14, border: "1px solid rgba(255,255,255,.07)", overflow: "auto", background: "rgba(255,255,255,.025)" }}>
        <div style={{ minWidth: 640 }}>
          <div
            className="os-eyebrow"
            style={{
              display: "grid",
              gridTemplateColumns: COLS,
              gap: 12,
              padding: "10px 18px",
              fontSize: 10.5,
              borderBottom: "1px solid rgba(255,255,255,.07)",
            }}
          >
            <span style={{ paddingLeft: 30 }}>Project</span>
            <span>Categories</span>
            <span>Published</span>
            <span>Featured</span>
            <span style={{ textAlign: "right" }}>Actions</span>
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={rows.map((r) => r.id)} strategy={verticalListSortingStrategy}>
              {rows.map((p) => (
                <Row
                  key={p.id}
                  p={p}
                  dragEnabled={dragEnabled}
                  onTogglePub={() => patch(p, { published: !p.published }, p.published ? "Moved to drafts" : "Published")}
                  onToggleFeat={() => patch(p, { featured: !p.featured }, p.featured ? "Removed from featured" : "Marked as featured")}
                  onEdit={() => openEdit(p)}
                />
              ))}
            </SortableContext>
          </DndContext>
          {rows.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", fontSize: 13.5, color: "var(--os-ink-4)" }}>
              {items.length === 0 ? "No projects yet — add one or import from GitHub." : "No projects match."}
            </div>
          ) : null}
        </div>
      </div>
      <style>{`
        .adm-prow:hover{background:rgba(255,255,255,.035)}
        .adm-grip{width:22px;height:26px;margin-left:-6px;border:0;border-radius:6px;background:transparent;color:#8d8ca3;display:grid;place-items:center;cursor:grab;opacity:.45;touch-action:none;flex-shrink:0;transition:opacity .15s,background-color .15s}
        .adm-prow:hover .adm-grip:not(:disabled){opacity:1}
        .adm-grip:hover:not(:disabled){background:rgba(255,255,255,.08)}
        .adm-grip:active:not(:disabled){cursor:grabbing}
        .adm-grip:disabled{cursor:default;opacity:.15}
      `}</style>
    </div>
  );
}
