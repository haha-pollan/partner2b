// The nightly fill job. Nothing here needs a person: it approves confident companies (each is checked, read and published only when
// its data is found), reads terms and the deep data for any listing that lacks them, sorts thin listings, and then acts on the verdicts.
import { db } from "@/lib/admin/session";
import { applyVerdicts, classifyLinks, recheckNoPublic, settleUnreadable } from "./classify";
import { fillDeep } from "./deep";
import { draftMany, type Approved } from "./directory";
import { fillTerms } from "./terms";
import { rereadSubmitted } from "./submitted";

const COLS = "id,name,website,domain,description,categories,partner_types,subtype,region,has_program,program_url,program_id";

export async function runFill(maxSeconds: number): Promise<string> {
  const t0 = Date.now(); const left = () => maxSeconds * 1000 - (Date.now() - t0);
  const notes: string[] = [];
  const step = async (label: string, minLeft: number, fn: () => Promise<string>) => {
    if (left() < minLeft) return;
    try { notes.push(await fn()); } catch (e) { notes.push(`${label} stopped: ${e instanceof Error ? e.message : "error"}`); }
  };

  // 0. Programs submitted through the public form are read again with the company's own text first.
  await step("submitted", 120_000, async () => { const x = await rereadSubmitted(Math.min(left() - 100_000, 120_000)); return `submitted programs updated ${x.done}, ${x.left} left`; });
  // 1. Companies the enrichment is sure about are approved; clearly wrong ones are rejected. Each approved company goes through the full gate.
  await step("approve", 120_000, async () => {
    await db("companies?status=eq.pending&confidence=lt.40", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "rejected" }) });
    const r = await db(`companies?status=eq.pending&confidence=gte.80&order=confidence.desc&limit=12&select=${COLS}`);
    const rows: Approved[] = r.ok ? await r.json() : [];
    if (!rows.length) return "no companies waiting";
    const ids = rows.map((x) => x.id).join(",");
    await db(`companies?id=in.(${ids})`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ status: "approved" }) });
    const v = await draftMany(rows);
    return `${rows.length} approved, ${v.filter((x) => x === "drafted").length} published, ${v.filter((x) => x === "held").length} held back`;
  });
  // 1b. Live listings flagged "no public program" are sorted: real programs are read in full, the rest unpublished.
  await step("nopublic", 100_000, async () => { const x = await recheckNoPublic(Math.min(left() - 80_000, 120_000)); return `no-public listings checked ${x.checked}, ${x.kept} real, ${x.unpublished} unpublished, ${x.left} left`; });
  // 2. Listings that lack terms or the deep read (added by hand, from submissions or by older runs).
  await step("terms", 90_000, async () => `terms read for ${(await fillTerms(Math.min(left() - 20_000, 150_000))).checked}`);
  await step("deep", 70_000, async () => `deep read for ${(await fillDeep(Math.min(left() - 40_000, 70_000) + 50_000, 1000, "ok")).checked}`);
  // 3. Thin listings are sorted and the verdicts applied.
  await step("sort", 60_000, async () => `sorted ${(await classifyLinks(Math.min(left() - 30_000, 60_000) + 40_000, 1000, "thin")).checked}`);
  await step("settle", 10_000, async () => { const a = await settleUnreadable(); return `unreadable: ${a.retried} read again, ${a.unpublished} unpublished`; });
  await step("apply", 10_000, async () => { const a = await applyVerdicts(); return `${a.swapped} links swapped, ${a.unpublished} unpublished`; });
  return notes.join("; ");
}
