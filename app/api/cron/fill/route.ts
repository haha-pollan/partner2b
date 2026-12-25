import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { runFill } from "@/lib/enrich/autofill";
import { db } from "@/lib/admin/session";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

// Called by the Vercel cron (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>".
export async function GET(req: Request) {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret) return NextResponse.json({ ok: false, error: "CRON_SECRET is not set" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  const note = await runFill(270);
  // The public site is refreshed after every run, so new and changed listings show without anyone pressing Publish.
  revalidateTag("programs");
  await db("enrich_state?id=eq.1", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ last_run_note: `fill: ${note}`.slice(0, 300) }) });
  return NextResponse.json({ ok: true, note });
}
