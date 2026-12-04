"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { AtSign } from "lucide-react";
import { SpamTraps, colomboTime, useCopy, useSendMessage } from "./bits";
import { useOs } from "./os-context";
import { EYEBROW, PageFrame } from "./page-frame";

export function ContactPage() {
  const { data } = useOs();
  const P = data.profile;
  const formRef = useRef<HTMLFormElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const [time, setTime] = useState("");
  const mail = useSendMessage();
  const { copied, copy } = useCopy();

  useEffect(() => {
    const tick = () => setTime(colomboTime());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 10_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  // Magnetic social tiles.
  useEffect(() => {
    const aside = asideRef.current;
    if (!aside || window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(pointer: coarse)").matches) return;
    let cur: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      const m = (e.target as HTMLElement).closest<HTMLElement>("[data-mag]");
      if (cur && cur !== m) {
        gsap.to(cur, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1,0.4)" });
        cur = null;
      }
      if (!m) return;
      const b = m.getBoundingClientRect();
      gsap.to(m, { x: (e.clientX - b.left - b.width / 2) * 0.12, y: (e.clientY - b.top - b.height / 2) * 0.2, duration: 0.4 });
      cur = m;
    };
    const onLeave = () => {
      if (cur) gsap.to(cur, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1,0.4)" });
      cur = null;
    };
    aside.addEventListener("pointermove", onMove);
    aside.addEventListener("pointerleave", onLeave);
    return () => {
      aside.removeEventListener("pointermove", onMove);
      aside.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (mail.state === "sending") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) gsap.to(form, { scale: 0.98, duration: 0.25, ease: "power2.out" });
    const ok = await mail.send(form);
    if (!ok) {
      gsap.to(form, { scale: 1, duration: 0.3 });
      return;
    }
    const showToast = () => {
      const t = toastRef.current;
      if (!t) return;
      t.style.display = "flex";
      gsap.fromTo(t, { x: 360, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "expo.out" });
      gsap.to(t, { x: 360, opacity: 0, duration: 0.5, delay: 4, onComplete: () => void (t.style.display = "none") });
    };
    if (reduce) {
      form.reset();
      mail.reset();
      showToast();
      return;
    }
    gsap
      .timeline()
      .to(form, { y: -40, opacity: 0, duration: 0.45, ease: "power3.in" })
      .add(() => {
        form.reset();
        mail.reset();
        showToast();
      })
      .to(form, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: "expo.out", delay: 0.3 });
  }

  const row: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, padding: "0 18px", borderBottom: "1px solid rgba(255,255,255,.06)", fontSize: 14 };
  const fieldLabel: React.CSSProperties = { width: 70, flexShrink: 0, color: "#8d8ca3" };

  return (
    <>
      <PageFrame label="Contact" title="Contact — New Message" windowHref="/?open=contact" aside={{ href: "/about", label: "About →" }} maxWidth={1220} stickyBar={false}>
        <section
          style={{
            padding: "clamp(28px,5vw,64px) clamp(28px,5vw,64px) 32px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))",
            gap: 28,
            alignItems: "end",
          }}
        >
          <h1 style={{ margin: 0, fontSize: "clamp(72px,11vw,170px)", fontWeight: 600, lineHeight: 0.84, letterSpacing: "-0.06em" }}>
            <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: ".06em" }}>
              <span data-w="" style={{ display: "inline-block" }}>
                Let&apos;s
              </span>
            </span>{" "}
            <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", paddingBottom: ".06em" }}>
              <span data-w="" style={{ display: "inline-block", fontWeight: 300, color: "#ff7a5c" }}>
                talk.
              </span>
            </span>
          </h1>
          <div data-in="" style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 500 }}>
            <span style={{ ...EYEBROW, display: "flex", alignItems: "center", gap: 8, color: "#a9a8bd" }}>
              <span className="os-pulse" style={{ width: 7, height: 7, borderRadius: "50%", background: "#3ddc84" }} />
              Usually replies within a day · {P.location.split(",")[0]} <span suppressHydrationWarning>{time || "--:--"}</span>
            </span>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, color: "#cfcee0", textWrap: "pretty" }}>
              Internships, academic collaborations, code review, or just a thoughtful technical conversation — I read every message, and I&apos;ll reply at the address you provide.
            </p>
          </div>
        </section>

        <section
          style={{
            padding: "0 clamp(16px,3vw,40px) clamp(16px,3vw,40px)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,380px),1fr))",
            gap: 14,
            alignItems: "start",
          }}
        >
          <form
            ref={formRef}
            data-in=""
            onSubmit={onSubmit}
            aria-label="Send a message"
            style={{ display: "flex", flexDirection: "column", borderRadius: 16, background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.08)", overflow: "hidden", minHeight: 520 }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                padding: "12px 18px",
                borderBottom: "1px solid rgba(255,255,255,.07)",
                background: "rgba(255,255,255,.02)",
              }}
            >
              <span style={{ ...EYEBROW, color: "#a9a8bd" }}>01 — Send a message</span>
              <button type="submit" disabled={mail.state === "sending"} className="osc-send">
                {mail.state === "sending" ? "Sending…" : "Send ↗"}
              </button>
            </div>
            <div style={{ ...row, padding: "12px 18px" }}>
              <span style={fieldLabel}>To</span>
              <span style={{ padding: "4px 10px", borderRadius: 999, background: "rgba(255,122,92,.16)", color: "#ffb4a2", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {P.name} &lt;{P.email}&gt;
              </span>
            </div>
            <label style={row} className="osc-row">
              <span style={fieldLabel}>Name</span>
              <input name="name" required autoComplete="name" placeholder="Your full name" maxLength={200} className="osc-input" />
            </label>
            <label style={row} className="osc-row">
              <span style={fieldLabel}>From</span>
              <input name="email" type="email" required autoComplete="email" placeholder="Your email" className="osc-input" />
            </label>
            <label style={row} className="osc-row">
              <span style={fieldLabel}>Subject</span>
              <input name="subject" placeholder="e.g. Internship, project collaboration, or technical question" maxLength={500} className="osc-input" />
            </label>
            <SpamTraps />
            <label style={{ flex: 1, display: "flex" }} className="osc-row">
              <span className="sr-only">Message</span>
              <textarea
                name="message"
                required
                placeholder="Introduce yourself and what you'd like to discuss—coursework, open source, a role, or a build idea."
                style={{ flex: 1, minHeight: 240, padding: 18, border: 0, outline: "none", resize: "none", background: "transparent", color: "#ecebf3", font: "inherit", fontSize: 15.5, lineHeight: 1.65 }}
              />
            </label>
            {mail.state === "error" ? (
              <p role="alert" style={{ margin: 0, padding: "12px 18px", borderTop: "1px solid rgba(255,95,87,.25)", background: "rgba(255,95,87,.1)", color: "#ff8a82", fontSize: 13.5 }}>
                {mail.error}
              </p>
            ) : null}
          </form>

          <aside ref={asideRef} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div data-in="" style={{ padding: 22, borderRadius: 16, background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.08)", display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ ...EYEBROW, color: "#a9a8bd", marginBottom: 10 }}>02 — Direct</span>
              {(
                [
                  ["email", "Email", P.email, `mailto:${P.email}`],
                  ["phone", "Phone", P.phone, `tel:${P.phoneHref}`],
                ] as const
              ).map(([k, label, value, href]) => (
                <div
                  key={k}
                  style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "12px 0", borderTop: "1px solid rgba(255,255,255,.06)" }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <span style={{ fontSize: 12.5, color: "#8d8ca3" }}>{label}</span>
                    <a href={href} style={{ fontSize: 19, fontWeight: 500, letterSpacing: "-0.01em" }}>
                      {value}
                    </a>
                  </div>
                  <button type="button" onClick={() => copy(k, value)} className="osc-copy">
                    {copied === k ? "Copied ✓" : "Copy"}
                  </button>
                </div>
              ))}
            </div>
            <div data-in="" style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10 }}>
              {data.socials.map((s) => (
                <a key={s.platform} href={s.url} target="_blank" rel="noopener" data-mag="" className="osc-social">
                  <span>{s.label}</span>
                  <span aria-hidden>↗</span>
                </a>
              ))}
            </div>
            <figure data-in="" style={{ margin: 0, padding: 22, borderRadius: 16, background: "rgba(255,122,92,.1)", border: "1px solid rgba(255,122,92,.22)", display: "flex", flexDirection: "column", gap: 14 }}>
              <blockquote style={{ margin: 0, fontSize: 18, lineHeight: 1.5, color: "#f6ddd6" }}>“{P.quote}”</blockquote>
              <figcaption style={{ ...EYEBROW, fontSize: 11, color: "#ffb4a2" }}>{P.name}</figcaption>
            </figure>
          </aside>
        </section>
        <style>{`
          .osc-send{padding:9px 18px;border:0;border-radius:9px;background:#ff7a5c;color:#240a04;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
          .osc-send:hover:not(:disabled){background:#ff9378}.osc-send:disabled{opacity:.7;cursor:progress}
          .osc-row{transition:background-color .2s,box-shadow .2s}.osc-row:hover{background:rgba(255,255,255,.03)}.osc-row:focus-within{background:rgba(255,122,92,.07);box-shadow:inset 3px 0 0 #ff7a5c}
          .osc-input{flex:1;min-width:0;padding:14px 0;border:0;outline:none;background:transparent;color:#ecebf3;font:inherit;font-size:15px}
          .osc-copy{padding:7px 12px;border:1px solid rgba(255,255,255,.14);border-radius:8px;background:transparent;color:#ecebf3;font-family:var(--font-geist-mono),monospace;font-size:11px;cursor:pointer}
          .osc-copy:hover{background:rgba(255,255,255,.08)}
          .osc-social{display:flex;align-items:center;justify-content:space-between;padding:0 18px;min-height:64px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.08);font-size:14.5px;font-weight:500;transition:border-color .3s;color:#ecebf3}
          .osc-social:hover{border-color:rgba(255,122,92,.5);color:#fff}
        `}</style>
      </PageFrame>

      <div
        ref={toastRef}
        role="status"
        style={{
          position: "fixed",
          right: 18,
          top: 44,
          zIndex: 1500,
          width: 320,
          display: "none",
          gap: 12,
          alignItems: "flex-start",
          padding: 14,
          borderRadius: 16,
          background: "rgba(28,29,46,.92)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,.12)",
          boxShadow: "0 24px 60px -20px rgba(0,0,0,.7)",
          color: "#ecebf3",
        }}
      >
        <span style={{ width: 34, height: 34, borderRadius: 9, background: "#ff7a5c", color: "#240a04", display: "grid", placeItems: "center", flexShrink: 0 }}>
          <AtSign size={16} aria-hidden />
        </span>
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <span style={{ fontSize: 13.5, fontWeight: 600 }}>Message sent</span>
          <span style={{ fontSize: 13, color: "#a9a8bd", lineHeight: 1.4 }}>Message sent — I&apos;ll get back to you soon.</span>
        </div>
      </div>
    </>
  );
}
