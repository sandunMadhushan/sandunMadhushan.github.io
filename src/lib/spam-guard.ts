/**
 * Layered, mostly invisible spam defence for the public contact form.
 *  1. Honeypot field bots fill in            → silently dropped
 *  2. Minimum fill time (humans take >3s)     → silently dropped
 *  3. Link / keyword heuristics               → silently dropped
 *  4. Per-IP and per-email rate limits        → 429
 *  5. Optional Cloudflare Turnstile           → 400 when enabled and failed
 * "Silently dropped" returns a normal success so bots get no signal to adapt to.
 */
import { prisma } from "@/lib/prisma";

const WINDOW_MS = 60 * 60 * 1000;
const IP_LIMIT = 5; // messages / hour / IP
const EMAIL_LIMIT = 3; // messages / hour / email (checked in the database)
const MIN_FILL_MS = 3000;
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

const hits = new Map<string, number[]>();

export function clientIp(req: Request): string {
  const h = req.headers;
  return (h.get("x-vercel-forwarded-for") ?? h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= IP_LIMIT) {
    hits.set(ip, list);
    return true;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return false;
}

const SPAM_WORDS = /\b(seo services?|backlinks?|crypto|bitcoin|casino|viagra|loan offer|guest post|rank (?:your|#?1)|whatsapp me|telegram)\b/i;

export type GuardResult = { verdict: "ok" } | { verdict: "drop"; reason: string } | { verdict: "reject"; status: number; error: string };

export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true; // not enabled
  if (!token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export async function guardContact(req: Request, body: Record<string, unknown>, fields: { email: string; message: string; name: string }): Promise<GuardResult> {
  if (typeof body.website === "string" && body.website.trim()) return { verdict: "drop", reason: "honeypot" };

  const started = Number(body._t);
  const age = Date.now() - started;
  if (!Number.isFinite(started) || age < MIN_FILL_MS || age > MAX_AGE_MS) return { verdict: "drop", reason: "timing" };

  const links = (fields.message.match(/https?:\/\/|www\./gi) ?? []).length;
  if (links > 2 || SPAM_WORDS.test(fields.message) || /https?:\/\//i.test(fields.name)) return { verdict: "drop", reason: "content" };

  const ip = clientIp(req);
  if (rateLimited(ip)) return { verdict: "reject", status: 429, error: "Too many messages from this connection. Please try again later or email me directly." };

  const recent = await prisma.message.count({ where: { email: fields.email, createdAt: { gt: new Date(Date.now() - WINDOW_MS) } } });
  if (recent >= EMAIL_LIMIT) return { verdict: "reject", status: 429, error: "You've sent several messages recently. I'll reply soon — or email me directly." };

  if (!(await verifyTurnstile(typeof body.turnstile === "string" ? body.turnstile : "", ip)))
    return { verdict: "reject", status: 400, error: "Please complete the human check and try again." };

  return { verdict: "ok" };
}
