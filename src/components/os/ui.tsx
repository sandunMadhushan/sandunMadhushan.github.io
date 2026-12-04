"use client";

import { useEffect, useLayoutEffect, useState, type ComponentType, type RefObject } from "react";
import gsap from "gsap";

/** Gradients used for app / section tiles across Sandun OS. */
export const OS_GRADS = {
  blue: "linear-gradient(180deg,#7fdcff,#2a86dc)",
  indigo: "linear-gradient(180deg,#aab0ff,#5059e0)",
  amber: "linear-gradient(180deg,#ffd789,#e58a1f)",
  green: "linear-gradient(180deg,#7ef0c2,#0e9f6c)",
  graphite: "linear-gradient(180deg,#4d4e60,#1b1c26)",
  coral: "linear-gradient(180deg,#ffab93,#e44a2f)",
  violet: "linear-gradient(180deg,#cdb0ff,#7446dc)",
} as const;

type IconCmp = ComponentType<{ size?: number; color?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;

/** Rounded gradient square with a white glyph — the OS "app icon" look. */
export function IconTile({
  icon: Icon,
  grad,
  size = 28,
  radius,
  glyph,
}: {
  icon: IconCmp;
  grad: string;
  size?: number;
  radius?: number;
  glyph?: number;
}) {
  const g = glyph ?? Math.round(size * 0.5);
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: radius ?? Math.round(size * 0.28),
        background: grad,
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
      }}
    >
      <Icon size={g} color="#ffffff" strokeWidth={2} aria-hidden />
    </span>
  );
}

/** iOS-style toggle. */
export function Switch({
  on,
  onToggle,
  label,
  small,
  disabled,
}: {
  on: boolean;
  onToggle: () => void;
  label: string;
  small?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={small ? "os-switch os-switch-sm" : "os-switch"}
      style={disabled ? { opacity: 0.5, cursor: "progress" } : undefined}
    >
      <span />
    </button>
  );
}

const COLOMBO = "Asia/Colombo";

/** Local time in Sri Lanka, refreshed every 10s. Empty on the server to avoid hydration drift. */
export function useColomboClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 10_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  if (!now) return { time: "", date: "", short: "" };
  const f = (o: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat("en-GB", { ...o, timeZone: COLOMBO }).format(now);
    } catch {
      return "";
    }
  };
  return {
    time: f({ hour: "2-digit", minute: "2-digit", hour12: false }),
    date: f({ weekday: "long", day: "numeric", month: "long" }),
    short: f({ weekday: "short", day: "numeric", month: "short" }),
  };
}

/**
 * Local copy of a server-provided value that resets whenever the server sends a new one
 * (e.g. after `router.refresh()`), while still allowing optimistic local edits.
 */
export function useSyncedState<T>(source: T) {
  const [state, setState] = useState(source);
  const [prev, setPrev] = useState(source);
  if (prev !== source) {
    setPrev(source);
    setState(source);
  }
  return [state, setState] as const;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Staggers `[data-in]` / `[data-row]` children in and counts `[data-count]` numbers up.
 * Runs on mount and whenever `key` changes.
 */
export function useAnimIn(ref: RefObject<HTMLElement | null>, key: unknown = 0) {
  useIsoLayoutEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const items = root.querySelectorAll("[data-in],[data-row]");
      if (items.length) {
        gsap.fromTo(
          items,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.55, ease: "power3.out", stagger: 0.035, overwrite: true, clearProps: "transform" },
        );
      }
      root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const n = Number(el.dataset.count);
        if (!Number.isFinite(n) || !n) return;
        const o = { v: 0 };
        gsap.to(o, {
          v: n,
          duration: 1.1,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = String(Math.round(o.v));
          },
        });
      });
    }, root);
    return () => ctx.revert();
  }, [key, ref]);
}

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .slice(0, 2)
    .join("");
}

const AVATAR_GRADS = [
  "linear-gradient(135deg,#ffab93,#e44a2f)",
  "linear-gradient(135deg,#7ef0c2,#0e9f6c)",
  "linear-gradient(135deg,#ffd789,#e58a1f)",
  "linear-gradient(135deg,#aab0ff,#5059e0)",
];

/** Stable avatar gradient for a string id. */
export function avatarGrad(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return AVATAR_GRADS[Math.abs(h) % AVATAR_GRADS.length];
}

/** "09:42" today, "Yesterday", weekday within a week, else "4 Dec". */
export function shortWhen(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const now = new Date();
  const day = 86_400_000;
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const t = date.getTime();
  if (t >= startToday) return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  if (t >= startToday - day) return "Yesterday";
  if (t >= startToday - 6 * day) return date.toLocaleDateString("en-GB", { weekday: "short" });
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function longWhen(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const s = shortWhen(date);
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  if (s === time) return `Today, ${time}`;
  if (s === "Yesterday") return `Yesterday, ${time}`;
  return `${date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}, ${time}`;
}
