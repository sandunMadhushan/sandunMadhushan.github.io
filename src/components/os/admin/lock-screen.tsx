"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import gsap from "gsap";
import { ArrowRight, House, LoaderCircle } from "lucide-react";
import { useColomboClock } from "@/components/os/ui";

/** Only same-origin admin paths are allowed as post-login destinations. */
function safeCallback(raw: string | null) {
  if (!raw || !raw.startsWith("/admin") || raw.startsWith("/admin/login")) return "/admin/dashboard";
  return raw;
}

export function AdminLockScreen() {
  const search = useSearchParams();
  const callbackUrl = safeCallback(search.get("callbackUrl"));
  const signedOut = search.get("signedOut") === "1";
  const { time, date } = useColomboClock();

  const rootRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  const [hint, setHint] = useState(signedOut ? "Signed out" : "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      gsap.from(root.querySelectorAll("[data-lk]"), { opacity: 0, y: 24, duration: 0.9, ease: "expo.out", stagger: 0.1 });
    }
    const t = window.setTimeout(() => (emailRef.current?.value ? pwRef.current : emailRef.current)?.focus(), 400);
    return () => window.clearTimeout(t);
  }, []);

  function shake() {
    if (pillRef.current) gsap.fromTo(pillRef.current, { x: -10 }, { x: 0, duration: 0.5, ease: "elastic.out(1,0.3)" });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const email = emailRef.current?.value.trim() ?? "";
    const password = pwRef.current?.value ?? "";
    if (!email) {
      setHint("Enter your email");
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setHint("Enter your password");
      shake();
      pwRef.current?.focus();
      return;
    }
    setBusy(true);
    setHint("");
    try {
      const res = await signIn("credentials", { email, password, redirect: false, callbackUrl });
      if (!res || res.error || !res.ok) {
        setBusy(false);
        setHint(res?.error === "CredentialsSignin" || !res?.error ? "Incorrect email or password" : "Could not sign in. Try again.");
        shake();
        if (pwRef.current) {
          pwRef.current.value = "";
          pwRef.current.focus();
        }
        return;
      }
      const root = rootRef.current;
      const go = () => {
        window.location.href = callbackUrl;
      };
      if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
      gsap
        .timeline({ onComplete: go })
        .to(root.querySelectorAll("[data-lk]"), { opacity: 0, y: -20, duration: 0.35, ease: "power2.in", stagger: 0.05 })
        .to(root, { opacity: 0, duration: 0.4, ease: "power2.out" }, "-=0.1");
    } catch {
      setBusy(false);
      setHint("Something went wrong. Check your connection.");
    }
  }

  return (
    <div className="os-root">
      <div
        ref={rootRef}
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "9vh 20px 6vh",
          background: "rgba(8,9,20,.38)",
          backdropFilter: "blur(40px) saturate(1.4)",
          WebkitBackdropFilter: "blur(40px) saturate(1.4)",
        }}
      >
        <div data-lk="" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minHeight: 150 }}>
          <span style={{ fontSize: 17, fontWeight: 500, color: "#dcdbe8", minHeight: 22 }}>{date}</span>
          <span
            suppressHydrationWarning
            style={{ fontSize: "clamp(72px,11vw,128px)", fontWeight: 600, letterSpacing: "-0.05em", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}
          >
            {time || " "}
          </span>
        </div>

        <form
          data-lk=""
          onSubmit={onSubmit}
          aria-label="Admin sign in"
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}
        >
          <span
            aria-hidden
            style={{
              width: 76,
              height: 76,
              borderRadius: "50%",
              background: "linear-gradient(135deg,#aab0ff,#5059e0)",
              display: "grid",
              placeItems: "center",
              fontSize: 26,
              fontWeight: 700,
              boxShadow: "0 20px 50px -15px rgba(91,99,230,.8)",
            }}
          >
            SM
          </span>
          <span style={{ fontSize: 17, fontWeight: 600 }}>Sandun Madhushan</span>
          <label className="sr-only" htmlFor="lk-email">
            Email
          </label>
          <input
            id="lk-email"
            ref={emailRef}
            name="email"
            type="email"
            autoComplete="username"
            placeholder="Email"
            style={{
              width: 230,
              padding: "8px 14px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,.14)",
              background: "rgba(255,255,255,.08)",
              color: "#ecebf3",
              font: "inherit",
              fontSize: 13,
              textAlign: "center",
              outline: "none",
            }}
          />
          <div
            ref={pillRef}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              width: 230,
              padding: "4px 4px 4px 14px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,.18)",
              background: "rgba(255,255,255,.12)",
            }}
          >
            <label className="sr-only" htmlFor="lk-password">
              Password
            </label>
            <input
              id="lk-password"
              ref={pwRef}
              name="password"
              type="password"
              placeholder="Enter password"
              autoComplete="current-password"
              style={{ flex: 1, minWidth: 0, border: 0, outline: "none", background: "transparent", color: "#fff", font: "inherit", fontSize: 13.5 }}
            />
            <button
              type="submit"
              aria-label="Sign in"
              disabled={busy}
              className="lk-go"
              style={{
                width: 28,
                height: 28,
                flexShrink: 0,
                border: 0,
                borderRadius: "50%",
                background: busy ? "#5b63e6" : "rgba(255,255,255,.2)",
                cursor: busy ? "progress" : "pointer",
                display: "grid",
                placeItems: "center",
                color: "#fff",
                transition: "background-color .15s",
              }}
            >
              {busy ? <LoaderCircle size={14} className="animate-spin" aria-hidden /> : <ArrowRight size={14} aria-hidden />}
            </button>
          </div>
          <span role="status" aria-live="polite" style={{ fontSize: 12.5, color: "#a9a8bd", minHeight: 16 }}>
            {hint}
          </span>
        </form>

        <Link data-lk="" href="/" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#cfcee0" }}>
          <House size={14} aria-hidden style={{ opacity: 0.8 }} />
          Admin Console · Back to site
        </Link>
      </div>
      <style>{`.lk-go:hover:not(:disabled){background:#5b63e6 !important}`}</style>
    </div>
  );
}
