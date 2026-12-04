"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SkillTechIcon } from "@/components/skill-tech-icon";
import { initialsOf, tintOf } from "./apps";

/** White rounded tile with the brand glyph, as in skills.json. */
export function SkillBadge({ name, icon, size = 34 }: { name: string; icon: string; size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.27),
        background: "#ecebf3",
        color: "#16161c",
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
      }}
    >
      <SkillTechIcon name={name} iconKey={icon} size={Math.round(size * 0.55)} className="os-skill-glyph" />
    </span>
  );
}

/**
 * Project cover: the real image when there is one, otherwise the design's hatched
 * placeholder with the project's initials.
 */
export function ProjectCover({
  src,
  title,
  categories,
  ratio = "16/10",
  radius = 12,
  initialsSize = 48,
  children,
  eager,
  style,
  dataAttr,
}: {
  src: string | null;
  title: string;
  categories: string[];
  ratio?: string;
  radius?: number;
  initialsSize?: number | string;
  children?: React.ReactNode;
  eager?: boolean;
  style?: React.CSSProperties;
  dataAttr?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImg = !!src && !failed;
  return (
    <div
      {...(dataAttr ? { [dataAttr]: "" } : {})}
      style={{
        position: "relative",
        aspectRatio: ratio,
        borderRadius: radius,
        overflow: "hidden",
        background: "repeating-linear-gradient(135deg,rgba(255,255,255,.06) 0 1px,transparent 1px 10px),#24263a",
        ...style,
      }}
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element -- covers come from arbitrary project hosts
        <img
          src={src}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          ref={(el) => {
            // An error that fired before hydration never reaches onError.
            if (el && el.complete && el.naturalWidth === 0) setFailed(true);
          }}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            fontSize: initialsSize,
            fontWeight: 600,
            letterSpacing: "-0.04em",
            color: tintOf(categories),
            opacity: 0.85,
          }}
        >
          {initialsOf(title)}
        </span>
      )}
      {children}
    </div>
  );
}

export type SendState = "idle" | "sending" | "sent" | "error";

/** Posts the contact form to /api/messages (stored in the admin inbox + emailed). */
export function useSendMessage() {
  const [state, setState] = useState<SendState>("idle");
  const [error, setError] = useState<string | null>(null);

  const send = useCallback(async (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const body = {
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      subject: String(fd.get("subject") ?? ""),
      message: String(fd.get("message") ?? ""),
      website: String(fd.get("website") ?? ""),
      _t: Number(fd.get("_t") ?? 0),
      turnstile: String(fd.get("cf-turnstile-response") ?? ""),
    };
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not send your message. Please email me directly.");
      setState("sent");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send your message.");
      setState("error");
      return false;
    }
  }, []);

  return { state, error, send, reset: () => setState("idle") };
}

/** Copy-to-clipboard button state. */
export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback((key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopied(key);
    window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
  }, []);
  return { copied, copy };
}

/** Colombo wall-clock time "HH:MM". */
export function colomboTime() {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Colombo" }).format(new Date());
  } catch {
    return "";
  }
}

const TURNSTILE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * Invisible anti-spam fields for a contact form: a honeypot, the time the form was shown,
 * and (only when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set) a Cloudflare Turnstile widget.
 */
export function SpamTraps() {
  const [t, setT] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setT(String(Date.now())), 0);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!TURNSTILE_KEY || !box.current) return;
    const render = () => {
      const w = window as unknown as { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => void } };
      if (w.turnstile && box.current && !box.current.childElementCount) w.turnstile.render(box.current, { sitekey: TURNSTILE_KEY, theme: "dark", size: "flexible" });
    };
    if (document.getElementById("cf-turnstile-js")) return void window.setTimeout(render, 300);
    const s = document.createElement("script");
    s.id = "cf-turnstile-js";
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }, []);
  return (
    <>
      <input type="hidden" name="_t" value={t} readOnly />
      <div aria-hidden style={{ position: "absolute", left: -9999, width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {TURNSTILE_KEY ? <div ref={box} style={{ minHeight: 65 }} /> : null}
    </>
  );
}
