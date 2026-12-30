import { TYPE_CONSULTING } from "@/lib/formsConfig";
import { db } from "@/lib/admin/session";
import { slugify } from "@/lib/admin/programs";
import { checkProgramLink } from "./classify";
import { readDeepFor } from "./deep";
import { readTermsFor } from "./terms";
import { ALL_CATEGORIES } from "./vocab";

export type Approved = { id: number; name: string; website: string | null; domain: string; description: string | null; categories: string[]; partner_types: string[]; subtype: string | null; region: string | null; has_program: boolean | null; program_url: string | null; program_id: number | null };

// Directory program types are the ones the directory already uses. Consulting, implementation firms and agencies are "Consulting and implementation".
function directoryTypes(c: Approved): string[] {
  const sub = c.subtype ?? "";
  const out = new Set<string>();
  if (/reseller|distributor/i.test(sub)) out.add("Reseller");
  if (/referral|affiliate/i.test(sub)) out.add("Referral");
  if (/msp/i.test(sub)) out.add("MSP");
  if (/oem/i.test(sub)) out.add("OEM or white label");
  if (c.partner_types.includes("Channel Partner") && !out.size) out.add("Reseller");
  if (c.partner_types.some((t) => t === "Agency Partner" || t === "AI and Automation Partner") || /integrator|consult|agency|builder/i.test(sub)) out.add(TYPE_CONSULTING);
  if (c.partner_types.includes("Technology Partner") || !out.size) out.add("Technology");
  return [...out];
}

// An approved company with a partner program page is added to the directory and published straight away.
export async function draftForDirectory(c: Approved): Promise<"drafted" | "held" | "exists" | "skipped"> {
  if (c.has_program !== true || !c.program_url || c.program_id || !/^https?:\/\//i.test(c.program_url)) return "skipped";
  let dom = "";
  try { dom = new URL(c.program_url).host.replace(/^www\./, ""); } catch { return "skipped"; }
  const slug = slugify(c.name);
  if (!slug || !dom) return "skipped";
  const dup = await db(`programs?or=(slug.eq.${encodeURIComponent(slug)},domain.eq.${encodeURIComponent(dom)},domain.eq.${encodeURIComponent(c.domain)})&select=id&limit=1`);
  const d = dup.ok ? await dup.json() : [];
  if (d[0]) { await db(`companies?id=eq.${c.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ program_id: d[0].id }) }); return "exists"; }
  const category = c.categories.find((x) => ALL_CATEGORIES.includes(x)) ?? "";
  if (!category) return "skipped";
  const mx = await db("programs?select=id&order=id.desc&limit=1");
  const next = ((mx.ok ? (await mx.json())[0]?.id : 0) || 0) + 1;
  const clean = (t: string | null) => (t ?? "").replace(/[–—]/g, ",").replace(/!/g, ".").trim() || null;
  const types = directoryTypes(c);
  // A listing goes live only when its link is a real page where outside companies can join. A better link on the same site is used if the page points to one.
  let link = await checkProgramLink(c.name, c.program_url);
  if (!link.ok && link.url !== c.program_url) { const second = await checkProgramLink(c.name, link.url); if (second.ok) link = second; }
  const live = link.ok;
  const ins = await db("programs", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({
    id: next, slug, company: c.name, product_category: category, program_types: types, primary_type: types[0], commission_models: ["Not published"], feature_tags: [],
    region: "Global", program_url: live ? link.url : c.program_url, domain: dom, description: clean(c.description), company_description: clean(c.description), tiers: [], benefits: [], how_it_works: [],
    verification_status: "not_verified", published: false, enrich_proposal: { classify: { verdict: link.verdict, reason: link.reason } },
  }) });
  if (!ins.ok) return "skipped";
  await db(`companies?id=eq.${c.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ program_id: next }) });
  if (!live) return "held";
  // All data is found before the listing goes live: terms from the official page, then the deep read. No terms found means it stays unpublished.
  const row = { id: next, company: c.name, program_url: link.url, tiers: [] as string[], enrich_proposal: { classify: { verdict: link.verdict, reason: link.reason } } as Record<string, unknown> };
  try { await readTermsFor(row); await readDeepFor(row); } catch { return "held"; }
  const chk = await db(`programs?id=eq.${next}&select=terms_status`);
  const st = chk.ok ? (await chk.json())[0]?.terms_status : null;
  if (st !== "ok") return "held";
  await db(`programs?id=eq.${next}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ published: true }) });
  return "drafted";
}

// Checks several companies at once (six at a time) so a big approval does not time out.
export async function draftMany(list: Approved[]) {
  const out: Awaited<ReturnType<typeof draftForDirectory>>[] = [];
  const q = [...list];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let c = q.shift(); c; c = q.shift()) out.push(await draftForDirectory(c)); }));
  return out;
}


// Reads terms and the deep data for one listing right away (used when a listing is added or saved by hand).
export async function readNow(id: number): Promise<void> {
  const r = await db(`programs?id=eq.${id}&select=id,company,program_url,tiers,enrich_proposal,terms_checked_at,deep_checked_at,terms_status&limit=1`);
  const p = r.ok ? (await r.json())[0] : null;
  if (!p?.program_url) return;
  if (!p.terms_checked_at) await readTermsFor(p);
  const t = await db(`programs?id=eq.${id}&select=terms_status,deep_checked_at&limit=1`);
  const q = t.ok ? (await t.json())[0] : null;
  if (q?.terms_status === "ok" && !q.deep_checked_at) await readDeepFor({ id: p.id, company: p.company, program_url: p.program_url, tiers: p.tiers });
}
