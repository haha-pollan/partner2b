"use server";
import { redirect } from "next/navigation";
import { db, logAction, requireStaff, requireSuper } from "@/lib/admin/session";
import { normaliseUrl } from "@/lib/builder2/intake";
import { hostOf, skipHost } from "@/lib/enrich/fetch";
import { fetchAll, findSources, runEnrichment } from "@/lib/enrich/run";
import { fillTerms } from "@/lib/enrich/terms";
import { fillDeep } from "@/lib/enrich/deep";
import { checkProgramLink, classifyLinks } from "@/lib/enrich/classify";
import { ALL_CATEGORIES, PARTNER_TYPES } from "@/lib/enrich/vocab";
import { slugify } from "@/lib/admin/programs";
import { AI_CATEGORIES } from "@/lib/ai";

const go = (q: Record<string, string>) => redirect(`/admin/enrichment?${new URLSearchParams(q).toString()}`);
const countOf = (r: Response) => Number((r.headers.get("content-range") || "").split("/")[1]) || 0;

type Approved = { id: number; name: string; website: string | null; domain: string; description: string | null; categories: string[]; partner_types: string[]; subtype: string | null; region: string | null; has_program: boolean | null; program_url: string | null; program_id: number | null };

// Directory program types are the ones the directory already uses. Services firms and agencies are "Services".
function directoryTypes(c: Approved): string[] {
  const sub = c.subtype ?? "";
  const out = new Set<string>();
  if (/reseller|distributor/i.test(sub)) out.add("Reseller");
  if (/referral|affiliate/i.test(sub)) out.add("Referral");
  if (/msp/i.test(sub)) out.add("MSP");
  if (/oem/i.test(sub)) out.add("OEM or white label");
  if (c.partner_types.includes("Channel Partner") && !out.size) out.add("Reseller");
  if (c.partner_types.some((t) => t === "Agency Partner" || t === "AI and Automation Partner") || /integrator|consult|agency|builder/i.test(sub)) out.add("Services");
  if (c.partner_types.includes("Technology Partner") || !out.size) out.add("Technology");
  return [...out];
}

// An approved company with a partner program page is added to the directory and published straight away.
async function draftForDirectory(c: Approved): Promise<"drafted" | "held" | "exists" | "skipped"> {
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
    verification_status: "not_verified", published: live, enrich_proposal: { classify: { verdict: link.verdict, reason: link.reason } },
  }) });
  if (!ins.ok) return "skipped";
  await db(`companies?id=eq.${c.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ program_id: next }) });
  return live ? "drafted" : "held";
}

// Checks several companies at once (six at a time) so a big approval does not time out.
async function draftMany(list: Approved[]) {
  const out: Awaited<ReturnType<typeof draftForDirectory>>[] = [];
  const q = [...list];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let c = q.shift(); c; c = q.shift()) out.push(await draftForDirectory(c)); }));
  return out;
}

async function applyReview(verb: string, ids: number[], f: FormData) {
  const staff = await requireStaff();
  const back = { tab: String(f.get("tab") || "review"), show: String(f.get("show") || "approved"), q: String(f.get("q") || "") };
  ids = ids.filter((n) => Number.isInteger(n) && n > 0).slice(0, 200);
  if (!ids.length || !["approve", "reject"].includes(verb)) return go({ ...back, msg: "Tick at least one company first" });
  const status = verb === "approve" ? "approved" : "rejected";
  const r = await db(`companies?id=in.(${ids.join(",")})&select=id,name,website,domain,description,categories,partner_types,subtype,region,has_program,program_url,program_id`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status }) });
  if (!r.ok) return go({ ...back, msg: `Could not save, nothing was changed (error ${r.status})` });
  const done: Approved[] = await r.json();
  if (!done.length) return go({ ...back, msg: "Nothing was changed, the company was not found" });
  await logAction(staff, `companies_${status}`, String(done.length), done.slice(0, 20).map((c) => c.id).join(","));
  const word = status === "approved" ? "Approved" : "Rejected";
  let drafted = 0, held = 0;
  if (status === "approved") for (const v of await draftMany(done)) { if (v === "drafted") drafted++; else if (v === "held") held++; }
  const tail = (drafted ? ` ${drafted} listing${drafted === 1 ? "" : "s"} published in the directory.` : "") + (held ? ` ${held} held back as unpublished because the link is not a real program page.` : "");
  return go({ ...back, msg: (done.length === 1 ? `${word}: ${done[0].name}.` : `${word} ${done.length} companies.`) + tail });
}

// Row buttons act on one company, the buttons under the list act on the ticked rows.
export async function reviewOne(verb: string, id: number, f: FormData) { return applyReview(verb, [id], f); }
export async function reviewMany(verb: string, f: FormData) { return applyReview(verb, f.getAll("id").map(Number), f); }

export async function approveConfident() {
  const staff = await requireSuper();
  const r = await db("companies?status=eq.pending&confidence=gte.80&select=id,name,website,domain,description,categories,partner_types,subtype,region,has_program,program_url,program_id", { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ status: "approved" }) });
  if (!r.ok) return go({ tab: "review", msg: `Could not save, nothing was changed (error ${r.status})` });
  const done: Approved[] = await r.json();
  let drafted = 0;
  const verdicts = await draftMany(done);
  drafted = verdicts.filter((v) => v === "drafted").length;
  const held = verdicts.filter((v) => v === "held").length;
  await logAction(staff, "companies_approve_confident", String(done.length));
  go({ tab: "review", msg: `${done.length} approved (confidence 80 or more).${drafted ? ` ${drafted} listings published in the directory.` : ""}${held ? ` ${held} held back as unpublished because the link is not a real program page.` : ""}` });
}

export async function addSource(f: FormData) {
  const staff = await requireStaff();
  const url = normaliseUrl(String(f.get("url") ?? ""));
  if (!url || skipHost(hostOf(url))) return go({ tab: "sources", msg: "Enter a valid page address" });
  const label = String(f.get("label") ?? "").trim().slice(0, 80);
  const t = String(f.get("type") ?? ""), c = String(f.get("category") ?? "");
  const r = await db("enrich_sources", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ url, label: label || null, kind: "list", partner_type_hint: PARTNER_TYPES.includes(t) ? t : null, category_hint: ALL_CATEGORIES.includes(c) ? c : null, added_by: staff.email }) });
  await logAction(staff, "enrich_source_add", url);
  go({ tab: "sources", msg: r.ok ? "Source added. It is read in the next run." : "That page is already a source." });
}

// Remove every source from one site (for example a list that keeps adding "(more)" pages). Falls back to switching them off if they are in use.
export async function removeSite(f: FormData) {
  const staff = await requireSuper();
  const host = String(f.get("host") ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].replace(/[^a-z0-9.-]/g, "");
  if (host.length < 4 || !host.includes(".")) return go({ tab: "sources", msg: "Enter a site, for example biochannelpartners.com" });
  const filter = `url=ilike.*${encodeURIComponent(host)}*`;
  const q = await db(`enrich_queue?status=eq.queued&source_id=in.(${((await (await db(`enrich_sources?select=id&${filter}&limit=2000`)).json()) as { id: number }[]).map((x) => x.id).join(",") || "0"})`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
  void q;
  const del = await db(`enrich_sources?${filter}`, { method: "DELETE", headers: { Prefer: "return=representation" } });
  let n = 0, how = "removed";
  if (del.ok) n = ((await del.json()) as unknown[]).length;
  else {
    const off = await db(`enrich_sources?${filter}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ active: false }) });
    if (off.ok) { n = ((await off.json()) as unknown[]).length; how = "switched off"; }
  }
  await logAction(staff, "enrich_remove_site", host, `${n} ${how}`);
  go({ tab: "sources", msg: `${n} sources from ${host} ${how}.` });
}

export async function toggleSource(f: FormData) {
  const staff = await requireStaff();
  const id = Number(f.get("id")), active = String(f.get("active")) === "true";
  if (!Number.isInteger(id) || id < 1) go({ tab: "sources" });
  await db(`enrich_sources?id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ active }) });
  await logAction(staff, "enrich_source_toggle", String(id), `active=${active}`);
  go({ tab: "sources" });
}

export async function runNow() {
  const staff = await requireSuper();
  const s = await runEnrichment({ maxSeconds: 200 });
  await logAction(staff, "enrich_run", undefined, s.note);
  go({ msg: s.note });
}

export async function findNow() {
  const staff = await requireSuper();
  let note = "";
  try { note = (await findSources()).note; } catch (e) { note = e instanceof Error && e.message === "not_configured" ? "OpenAI key missing" : "Source search failed"; }
  await logAction(staff, "enrich_find_sources", undefined, note);
  go({ tab: "sources", msg: note });
}

export async function setCap(f: FormData) {
  const staff = await requireSuper();
  const cap = Math.max(10, Math.min(3000, Math.round(Number(f.get("cap")) || 300)));
  await db("enrich_state?id=eq.1", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ daily_cap: cap }) });
  await logAction(staff, "enrich_cap", undefined, String(cap));
  go({ msg: `Daily cap saved: ${cap} companies` });
}

export async function togglePause(f: FormData) {
  const staff = await requireSuper();
  const paused = String(f.get("paused")) === "true";
  await db("enrich_state?id=eq.1", { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ paused }) });
  await logAction(staff, "enrich_pause", undefined, `paused=${paused}`);
  go({ msg: paused ? "Paused. Nothing runs until you resume." : "Resumed" });
}

// Snowball: the partner page of every published directory program becomes a source, so the partners listed there are found.
export async function addProgramPagesAsSources() {
  const staff = await requireSuper();
  const rows = await fetchAll<{ company: string; product_category: string | null; program_url: string | null }>("programs?select=company,product_category,program_url&published=eq.true&order=id.asc");
  const seen = new Set<string>();
  const body: Record<string, unknown>[] = [];
  for (const p of rows) {
    const url = normaliseUrl(String(p.program_url ?? ""));
    if (!url || skipHost(hostOf(url)) || seen.has(url)) continue;
    seen.add(url);
    body.push({ url, label: `${p.company} partner page`.slice(0, 80), kind: "list", partner_type_hint: null, category_hint: p.product_category && ALL_CATEGORIES.includes(p.product_category) ? p.product_category : null, added_by: "directory partner pages" });
  }
  let added = 0;
  for (let i = 0; i < body.length; i += 200) {
    const res = await db("enrich_sources?on_conflict=url&select=id", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify(body.slice(i, i + 200)) });
    if (res.ok) added += ((await res.json()) as unknown[]).length;
  }
  await logAction(staff, "enrich_add_program_pages", String(added));
  go({ tab: "sources", msg: `${added} partner pages added as sources (${body.length - added} were already there). They are read 8 per run.` });
}

// Starting set: every published directory program becomes an approved vendor record.
export async function importDirectory() {
  const staff = await requireSuper();
  const rows = await fetchAll<{ id: number; company: string; domain: string | null; product_category: string | null; program_url: string | null }>("programs?select=id,company,domain,product_category,program_url&published=eq.true&order=id.asc");
  const aiPartners = AI_CATEGORIES.some((c) => c.name === "AI integrators and consultancies") ? "AI integrators and consultancies" : "";
  const body = rows.filter((p) => p.domain && p.company).map((p) => {
    const domain = String(p.domain).toLowerCase().replace(/^www\./, "");
    const side = !!aiPartners && p.product_category === aiPartners;
    return {
      domain, name: p.company, website: `https://${domain}`, company_kind: side ? "partner_side" : "vendor",
      partner_types: side ? ["Agency Partner", "AI and Automation Partner"] : ["Technology Partner"], categories: p.product_category ? [p.product_category] : [],
      has_program: true, program_url: p.program_url, program_id: p.id, status: "approved", added_by: "directory", confidence: 100, source_url: "https://partner2b.com/directory",
    };
  });
  let added = 0;
  for (let i = 0; i < body.length; i += 200) {
    const res = await db("companies?on_conflict=domain&select=id", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify(body.slice(i, i + 200)) });
    if (res.ok) added += ((await res.json()) as unknown[]).length;
  }
  await logAction(staff, "enrich_import_directory", String(added));
  go({ msg: `${added} directory programs added as vendors` });
}

export async function runTerms() {
  const staff = await requireSuper();
  let note = "";
  try { const r = await fillTerms(250_000); note = `Read the terms of ${r.checked} programs`; }
  catch (e) { note = e instanceof Error && e.message === "not_configured" ? "OpenAI key missing" : `Stopped: ${e instanceof Error ? e.message : "error"}`; }
  await logAction(staff, "terms_run", undefined, note);
  go({ msg: note });
}

export async function showTerms(f: FormData) {
  const staff = await requireSuper();
  const on = String(f.get("on")) === "true";
  const r = await db(`programs?terms_status=eq.ok&terms_public=eq.${on ? "false" : "true"}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ terms_public: on }) });
  await logAction(staff, on ? "terms_show" : "terms_hide", undefined, r.ok ? "ok" : "failed");
  go({ msg: r.ok ? (on ? "Terms are now shown on listings. Press Publish changes now to refresh the site." : "Terms are hidden from listings. Press Publish changes now to refresh the site.") : "Could not save" });
}

export async function runDeep(f: FormData) {
  const staff = await requireSuper();
  const limit = Math.max(1, Math.min(2000, Number(f.get("limit")) || 50));
  let note = "";
  try { const r = await fillDeep(250_000, limit, String(f.get("group") || "ok")); note = `Read the pages of ${r.checked} programs a second time`; }
  catch (e) { note = e instanceof Error && e.message === "not_configured" ? "OpenAI key missing" : `Stopped: ${e instanceof Error ? e.message : "error"}`; }
  await logAction(staff, "deep_run", undefined, note);
  go({ msg: note });
}

export async function runClassify(f: FormData) {
  const staff = await requireSuper();
  const limit = Math.max(1, Math.min(800, Number(f.get("limit")) || 100));
  let note = "";
  try { const r = await classifyLinks(250_000, limit, String(f.get("group") || "thin")); note = `Sorted ${r.checked} links`; }
  catch (e) { note = e instanceof Error && e.message === "not_configured" ? "OpenAI key missing" : `Stopped: ${e instanceof Error ? e.message : "error"}`; }
  await logAction(staff, "classify_run", undefined, note);
  go({ msg: note });
}
