// Daily limits without storing anything on the device. A visitor is a hash of address and browser plus a secret, counted per day.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/admin/session";

export const COOKIE = "p2b_chat";
export const LIMITS = {
  anonAnswers: 2, userAnswers: 15,
  anonAttempts: 30, userAttempts: 60,
  signupsPerDay: 6,
  allAnswers: Number(process.env.CHAT_DAILY_CAP || 500),
  allAttempts: 4000,
};
const secret = () => (process.env.SUPABASE_SERVICE_ROLE_KEY || "x").trim();
const today = () => new Date().toISOString().slice(0, 10);

export async function visitorKey(): Promise<string> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  return createHash("sha256").update(`${ip}|${h.get("user-agent") ?? ""}|${secret()}`).digest("hex").slice(0, 24);
}

const sign = (id: string) => createHmac("sha256", secret()).update(id).digest("hex").slice(0, 32);
export const cookieValue = (id: string) => `${id}.${sign(id)}`;

export async function currentUserId(): Promise<string | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [id, sig] = v.split(".");
  if (!id || !sig || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const want = sign(id);
  if (sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return null;
  return id;
}

// Adds one to a counter and returns the new total for today. A failure counts as "over", so the chat never runs without its limits.
export async function bump(k: string): Promise<number> {
  try {
    const r = await db("rpc/chat_bump", { method: "POST", body: JSON.stringify({ p_day: today(), p_k: k }) });
    if (!r.ok) return 1_000_000;
    const n = await r.json();
    return typeof n === "number" ? n : 1_000_000;
  } catch { return 1_000_000; }
}

export async function logMessage(userId: string | null, question: string, status: string, slugs: string[]) {
  try {
    await db("chat_messages", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ user_id: userId, question: question.slice(0, 300), status, slugs }) });
  } catch { /* a missing log line is fine */ }
}
