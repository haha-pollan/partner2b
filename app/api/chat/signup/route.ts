import { NextResponse } from "next/server";
import { db } from "@/lib/admin/session";
import { COOKIE, LIMITS, bump, cookieValue, visitorKey } from "@/lib/chat/limits";

export const runtime = "nodejs";
const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

// Free account for the chat: an email and a consent tick. Not verified by email yet, so it only unlocks more questions, never any personal data.
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return fail("Something went wrong. Try again."); }
  if (String(b.website_confirm ?? "").trim()) return fail("Something went wrong. Try again.");
  const email = String(b.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail("Please enter a valid email address.");
  if (b.consent !== true) return fail("Please tick the box to create your account.");
  if ((await bump(`su:${await visitorKey()}`)) > LIMITS.signupsPerDay) return fail("Too many attempts. Try again later.", 429);

  let id = "";
  const ins = await db("chat_users?on_conflict=email", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify({ email, consent: true }) });
  if (ins.ok) { const rows = await ins.json(); id = rows?.[0]?.id ?? ""; }
  if (!id) return fail("Something went wrong. Try again.", 502);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, cookieValue(id), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 180 });
  return res;
}
