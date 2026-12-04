"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ArrowLeft, Mail, MailOpen, Reply, Send, Trash2 } from "lucide-react";
import { avatarGrad, initialsOf, longWhen, shortWhen, useSyncedState } from "@/components/os/ui";
import { apiJson, useConsole } from "./console-context";

export type AdminMessage = {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  read: boolean;
  createdAt: string;
};

export function MessagesView({ messages, initialId }: { messages: AdminMessage[]; initialId: string | null }) {
  const router = useRouter();
  const { q, flash } = useConsole();
  const [items, setItems] = useSyncedState(messages);
  const [sel, setSel] = useState<string | null>(() =>
    initialId && messages.some((m) => m.id === initialId) ? initialId : null,
  );
  const [mobileReader, setMobileReader] = useState(!!initialId);
  const [composing, setComposing] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [armed, setArmed] = useState(false);
  const readerRef = useRef<HTMLElement>(null);
  /** Only messages the admin actually opens are marked read (not the auto-selected first one). */
  const explicit = useRef(!!initialId);
  const [openTick, setOpenTick] = useState(0);

  // Desktop: default to the newest message.
  useEffect(() => {
    if (!sel && items.length && window.innerWidth >= 720) setSel(items[0].id);
  }, [sel, items]);

  const query = q.trim().toLowerCase();
  const list = useMemo(
    () => items.filter((m) => !query || `${m.name} ${m.email} ${m.subject ?? ""} ${m.message}`.toLowerCase().includes(query)),
    [items, query],
  );
  const cur = items.find((m) => m.id === sel) ?? null;

  // Mark read when opened; animate the reader in.
  useEffect(() => {
    if (!cur) return;
    setComposing(false);
    setArmed(false);
    setBody("");
    setSubject(cur.subject?.trim() ? `Re: ${cur.subject.trim()}` : "Re: Your portfolio message");
    if (readerRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.fromTo(readerRef.current, { opacity: 0, x: 10 }, { opacity: 1, x: 0, duration: 0.35, ease: "power3.out" });
    }
    if (!cur.read && explicit.current) {
      setItems((l) => l.map((m) => (m.id === cur.id ? { ...m, read: true } : m)));
      apiJson(`/api/messages/${cur.id}`, "PATCH", { read: true })
        .then(() => router.refresh())
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur?.id, openTick]);

  function open(id: string) {
    explicit.current = true;
    setOpenTick((t) => t + 1);
    setSel(id);
    setMobileReader(true);
  }

  async function toggleRead() {
    if (!cur) return;
    const read = !cur.read;
    setItems((l) => l.map((m) => (m.id === cur.id ? { ...m, read } : m)));
    try {
      await apiJson(`/api/messages/${cur.id}`, "PATCH", { read });
      flash(read ? "Marked as read" : "Marked as unread");
      if (!read) {
        explicit.current = false;
        setMobileReader(false);
      }
      router.refresh();
    } catch (e) {
      flash(e instanceof Error ? e.message : "Update failed", "error");
    }
  }

  async function remove() {
    if (!cur) return;
    if (!armed) return setArmed(true);
    const id = cur.id;
    try {
      await apiJson(`/api/messages/${id}`, "DELETE");
      const rest = items.filter((m) => m.id !== id);
      setItems(rest);
      setSel(window.innerWidth >= 720 ? (rest[0]?.id ?? null) : null);
      setMobileReader(false);
      flash("Message deleted");
      router.refresh();
    } catch (e) {
      flash(e instanceof Error ? e.message : "Delete failed", "error");
    }
  }

  async function sendReply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cur || !body.trim()) return;
    setSending(true);
    try {
      await apiJson(`/api/messages/${cur.id}/reply`, "POST", { text: body.trim(), subject: subject.trim() || undefined });
      flash(`Reply sent to ${cur.email}`);
      setComposing(false);
      setBody("");
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not send reply", "error");
    } finally {
      setSending(false);
    }
  }

  const mailto = cur ? `mailto:${cur.email}?subject=${encodeURIComponent(subject || "Re: Your portfolio message")}` : "#";

  return (
    <div className="adm-inbox" data-reader-open={mobileReader || undefined}>
      <div className="adm-inbox-list">
        {list.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => open(m.id)}
            aria-current={m.id === sel ? "true" : undefined}
            className="os-row-btn"
            style={{ display: "flex", gap: 10, padding: "14px 16px", background: m.id === sel ? "rgba(91,99,230,.22)" : undefined }}
          >
            <span
              aria-label={m.read ? undefined : "Unread"}
              style={{ width: 8, height: 8, marginTop: 6, flexShrink: 0, borderRadius: "50%", background: m.read ? "transparent" : "#5b9bff" }}
            />
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.name}</span>
                <span className="os-mono" suppressHydrationWarning style={{ fontSize: 11, color: "var(--os-ink-4)", flexShrink: 0 }}>
                  {shortWhen(m.createdAt)}
                </span>
              </span>
              <span style={{ fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.subject || "No subject"}</span>
              <span
                style={{
                  fontSize: 12.5,
                  color: "var(--os-ink-4)",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {m.message}
              </span>
            </span>
          </button>
        ))}
        {list.length === 0 ? (
          <div style={{ padding: "40px 16px", textAlign: "center", fontSize: 13, color: "var(--os-ink-4)" }}>{items.length ? "No messages match." : "Inbox zero."}</div>
        ) : null}
      </div>

      {cur ? (
        <article ref={readerRef} className="adm-inbox-reader" style={{ minWidth: 0, overflow: "auto", padding: "24px clamp(16px,2.4vw,28px)", display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
            <button type="button" className="os-btn os-btn-ghost adm-inbox-back" onClick={() => setMobileReader(false)}>
              <ArrowLeft size={13} aria-hidden />
              Inbox
            </button>
            <span style={{ flex: 1 }} />
            <button type="button" onClick={() => setComposing((v) => !v)} className="os-btn os-btn-primary" aria-expanded={composing}>
              <Reply size={13} aria-hidden />
              Reply
            </button>
            <button type="button" onClick={toggleRead} className="os-btn os-btn-ghost">
              {cur.read ? <Mail size={13} aria-hidden /> : <MailOpen size={13} aria-hidden />}
              {cur.read ? "Mark unread" : "Mark read"}
            </button>
            <button
              type="button"
              onClick={remove}
              aria-label={armed ? "Confirm delete" : "Delete message"}
              className="os-btn os-btn-ghost"
              style={armed ? { background: "#ff5f57", borderColor: "#ff5f57" } : { padding: "7px 10px" }}
            >
              <Trash2 size={13} aria-hidden />
              {armed ? "Delete?" : null}
            </button>
          </div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 600, letterSpacing: "-0.025em" }}>{cur.subject || "No subject"}</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 16, borderBottom: "1px solid rgba(255,255,255,.07)" }}>
            <span
              aria-hidden
              style={{
                width: 40,
                height: 40,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                fontSize: 14,
                fontWeight: 600,
                background: avatarGrad(cur.id),
                flexShrink: 0,
              }}
            >
              {initialsOf(cur.name)}
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{cur.name}</span>
              <a href={`mailto:${cur.email}`} className="os-mono" style={{ fontSize: 12, color: "var(--os-ink-4)", overflow: "hidden", textOverflow: "ellipsis" }}>
                {cur.email}
              </a>
            </div>
            <span className="os-mono" suppressHydrationWarning style={{ fontSize: 12, color: "var(--os-ink-4)", textAlign: "right" }}>
              {longWhen(cur.createdAt)}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: "#dcdbe8", whiteSpace: "pre-wrap", maxWidth: 640, overflowWrap: "anywhere" }}>{cur.message}</p>

          {composing ? (
            <form onSubmit={sendReply} className="os-card" style={{ display: "flex", flexDirection: "column", gap: 12, padding: 16, maxWidth: 680 }}>
              <span style={{ fontSize: 12.5, color: "var(--os-ink-3)" }}>
                Sent by email to <span style={{ color: "var(--os-ink)" }}>{cur.email}</span>
              </span>
              <label className="os-field">
                <span className="os-label">Subject</span>
                <input className="os-input os-input-sm" value={subject} onChange={(e) => setSubject(e.target.value)} />
              </label>
              <label className="os-field">
                <span className="os-label">Message</span>
                <textarea className="os-input" rows={6} autoFocus value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your reply…" />
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <a href={mailto} className="os-btn-link" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Mail size={12} aria-hidden />
                  Open in mail app instead
                </a>
                <span style={{ flex: 1 }} />
                <button type="button" className="os-btn os-btn-ghost" onClick={() => setComposing(false)}>
                  Cancel
                </button>
                <button type="submit" className="os-btn os-btn-primary" disabled={sending || !body.trim()}>
                  <Send size={13} aria-hidden />
                  {sending ? "Sending…" : "Send reply"}
                </button>
              </div>
            </form>
          ) : null}
        </article>
      ) : (
        <div className="adm-inbox-reader" style={{ display: "grid", placeItems: "center", fontSize: 13, color: "var(--os-ink-4)" }}>
          {items.length ? "Select a message" : "Nothing to read"}
        </div>
      )}

      <style>{`
        .adm-inbox{height:100%;display:grid;grid-template-columns:minmax(240px,340px) minmax(0,1fr)}
        .adm-inbox-list{border-right:1px solid rgba(255,255,255,.07);overflow:auto}
        .adm-inbox-back{display:none}
        @media (max-width:719px){
          .adm-inbox{grid-template-columns:1fr}
          .adm-inbox-list{border-right:0}
          .adm-inbox[data-reader-open] .adm-inbox-list{display:none}
          .adm-inbox:not([data-reader-open]) .adm-inbox-reader{display:none !important}
          .adm-inbox-back{display:inline-flex}
        }
      `}</style>
    </div>
  );
}
