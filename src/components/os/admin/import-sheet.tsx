"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, LoaderCircle, Lock } from "lucide-react";
import type { GithubRepoSummary } from "@/lib/github-import";
import { apiJson } from "./console-context";
import { SheetFrame } from "./project-sheet";

/** Accepts `owner/repo`, `github.com/owner/repo` or a full https URL. */
function parseRepoInput(raw: string): { owner: string; name: string } | null {
  const t = raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/^github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "");
  const [owner, name] = t.split("/");
  if (!owner || !name || !/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(name)) return null;
  return { owner, name };
}

export function ImportSheet({
  onClose,
  onImported,
  onError,
}: {
  onClose: () => void;
  onImported: (projectId: string, title: string) => void;
  onError: (message: string) => void;
}) {
  const [repoInput, setRepoInput] = useState("");
  const [repos, setRepos] = useState<GithubRepoSummary[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiJson<{ repos: GithubRepoSummary[] }>("/api/admin/github/repos", "GET")
      .then((d) => alive && setRepos(d.repos))
      .catch((e: unknown) => alive && setListError(e instanceof Error ? e.message : "Could not list repositories."));
    return () => {
      alive = false;
    };
  }, []);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return (repos ?? []).filter((r) => !f || `${r.name} ${r.description ?? ""} ${r.language ?? ""}`.toLowerCase().includes(f));
  }, [repos, filter]);

  async function importRepo(owner: string, name: string) {
    const key = `${owner}/${name}`;
    setBusy(key);
    try {
      const r = await apiJson<{ id: string; slug: string }>("/api/admin/github/import", "POST", { owner, name });
      onImported(r.id, name);
    } catch (e) {
      setBusy(null);
      onError(e instanceof Error ? e.message : "Import failed");
    }
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = parseRepoInput(repoInput);
    if (!parsed) return onError("Use owner/repo or a github.com URL.");
    void importRepo(parsed.owner, parsed.name);
  }

  return (
    <SheetFrame
      title="Import from GitHub"
      onClose={onClose}
      onSubmit={onSubmit}
      footer={
        <>
          <Link href="/admin/projects/import" className="os-btn-link" style={{ fontSize: 12.5 }}>
            Open full importer
          </Link>
          <span style={{ flex: 1 }} />
          <button type="button" onClick={onClose} className="os-btn os-btn-ghost" style={{ padding: "9px 14px" }}>
            Cancel
          </button>
          <button type="submit" disabled={!!busy || !repoInput.trim()} className="os-btn os-btn-primary" style={{ padding: "9px 16px" }}>
            {busy ? "Importing…" : "Import repo"}
          </button>
        </>
      }
    >
      <label className="os-field">
        <span className="os-label">GitHub repository</span>
        <input
          name="repo"
          value={repoInput}
          onChange={(e) => setRepoInput(e.target.value)}
          placeholder="github.com/sandunmadhushan/repo"
          spellCheck={false}
          className="os-input os-mono"
          style={{ fontSize: 13, borderColor: "rgba(91,99,230,.5)", background: "rgba(91,99,230,.08)" }}
        />
        <span style={{ fontSize: 12, color: "var(--os-ink-4)" }}>
          Title, description, languages and README are pulled from the repo. The project is created as a draft-ready entry you can review before publishing.
        </span>
      </label>

      <div className="os-field" style={{ gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <span className="os-label">Your repositories</span>
          {repos && repos.length > 6 ? (
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter…"
              aria-label="Filter repositories"
              className="os-input os-input-sm"
              style={{ width: 150 }}
            />
          ) : null}
        </div>
        <div className="os-card" style={{ overflow: "hidden" }}>
          {listError ? (
            <p style={{ margin: 0, padding: 16, fontSize: 12.5, lineHeight: 1.55, color: "var(--os-ink-3)" }}>{listError}</p>
          ) : !repos ? (
            <p style={{ margin: 0, padding: 16, fontSize: 12.5, color: "var(--os-ink-4)", display: "flex", gap: 8, alignItems: "center" }}>
              <LoaderCircle size={14} className="animate-spin" aria-hidden /> Loading repositories…
            </p>
          ) : shown.length === 0 ? (
            <p style={{ margin: 0, padding: 16, fontSize: 12.5, color: "var(--os-ink-4)" }}>No repositories match.</p>
          ) : (
            shown.map((r) => {
              const key = `${r.owner}/${r.name}`;
              return (
                <div
                  key={r.id}
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderBottom: "1px solid rgba(255,255,255,.05)" }}
                >
                  <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
                      {r.private ? <Lock size={11} aria-label="Private" style={{ opacity: 0.6, flexShrink: 0 }} /> : null}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--os-ink-4)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {[r.language, r.description].filter(Boolean).join(" · ") || "No description"}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => importRepo(r.owner, r.name)}
                    className="os-btn os-btn-ghost"
                    style={{ padding: "5px 10px", fontSize: 12 }}
                  >
                    {busy === key ? <LoaderCircle size={12} className="animate-spin" aria-hidden /> : <Download size={12} aria-hidden />}
                    Import
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </SheetFrame>
  );
}
