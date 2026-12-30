// Fills in the empty directory listings (no tiers, no benefits, no feature tags) by reading each program's own page.
// Mode lives in enrich_state.programs_mode: "off" does nothing, "review" only stores a proposal on the row,
// "live" also writes the fields. Each listing is tried once (enrich_checked_at).
import { db } from "@/lib/admin/session";
import { COMMISSION_MODELS, FEATURE_TAGS, PROGRAM_TYPES } from "@/lib/admin/programs";
import { allowedByRobots, extract, hostOf, safeGet } from "./fetch";
import { askJson } from "./llm";
import { pick, pickOne } from "./vocab";

type Row = { id: number; company: string; program_url: string; primary_type: string; program_types: string[] };
type Answer = { is_program_page?: boolean; verdict_note?: string; program_types?: unknown; primary_type?: string; tiers?: unknown; benefits?: unknown; feature_tags?: unknown; commission_models?: unknown; requirements?: string; confidence?: number };

const clean = (s: unknown, n: number) => String(s ?? "").replace(/\s*[—–]\s*/g, ", ").replace(/!/g, ".").replace(/\s+/g, " ").trim().slice(0, n);
const list = (v: unknown, max: number, len: number) =>
  (Array.isArray(v) ? v : []).map((x) => clean(x, len)).filter((x) => x.length > 1).filter((x, i, a) => a.indexOf(x) === i).slice(0, max);
const MORE = /benefit|tier|level|commission|program|how[- ]it[- ]works|reward|incentive|partner-types|types/i;

const SYS = `You read the partner program page of one company for a directory of B2B partner programs. Use only the page text given. Never use the company name or your own knowledge to fill a field. Return JSON:
{"is_program_page":true|false,"verdict_note":"","program_types":[],"primary_type":"","tiers":[],"benefits":[],"feature_tags":[],"commission_models":[],"requirements":"","confidence":0}
- is_program_page: true only if the company itself runs a program here for outside companies to join (partner, reseller, referral, affiliate, integration, channel or agency program). False when the page lists partners the company already works with, describes a joint venture, an award, or the company being a partner of another vendor, explains another vendor's program or tiers, is a client-facing directory, a plain integrations list, a product or services page, a blog post, a login page or an error page.
- verdict_note: at most 120 characters, why, plain words.
- program_types: from ${JSON.stringify(PROGRAM_TYPES)}. Reseller for reseller, VAR, distributor or channel resale. Referral for referral or affiliate. Technology for integration, alliance, marketplace or ISV. Consulting and implementation for consulting, implementation, agency or system integrator partners. MSP for managed service providers. OEM or white label only if stated. Only types the page offers, in order of first appearance.
- primary_type: the main one, from program_types.
- tiers: level or partner-type names of THIS company's program, exactly as written (for example Silver, Gold, Referral Partner). Never tiers of another vendor's program. [] if the page names none. Do not invent levels.
- benefits: at most 8, each under 90 characters, only what a partner receives by joining (margin, leads, training, support, funds, listing, tools, access). Not product features, not what the company's services do for its customers, not marketing lines. [] if the page states none.
- feature_tags: from ${JSON.stringify(FEATURE_TAGS)}. Add a tag only if the page says it in so many words (deal registration, a partner portal or partner login, training or academy, certification, co-marketing or MDF funds, co-selling, marketplace listing, a partner directory listing, tiered benefits).
- commission_models: from ${JSON.stringify(COMMISSION_MODELS)}. Referral fee for referral, affiliate, commission or reward. Discount on resale for margin, discount or rebate. Revenue share only if stated. ["Not published"] if the page gives none. A label does not need a figure.
- requirements: only a legal or availability note (for example invitation only, restricted countries), else "".
- confidence: 0 to 100, how sure you are that every field is right and comes from the text.
No dashes, no exclamation marks.`;

async function modeOf(): Promise<string> {
  const r = await db("enrich_state?id=eq.1&select=programs_mode");
  const rows = r.ok ? await r.json() : [];
  const m = String(rows[0]?.programs_mode ?? "off");
  return m === "review" || m === "live" ? m : "off";
}

async function readPage(url: string): Promise<{ text: string; note: string }> {
  if (!(await allowedByRobots(url))) return { text: "", note: "blocked by robots.txt" };
  const page = await safeGet(url);
  if (!page.ok) return { text: "", note: `page error: ${page.error ?? page.status}` };
  const ex = extract(page.html, page.url, 6000);
  let text = `TITLE: ${ex.title}\nDESCRIPTION: ${ex.description}\nPAGE TEXT:\n${ex.text}`;
  // Many program pages keep tiers or benefits on a sub page, so read one more page on the same site.
  const host = hostOf(page.url);
  const more = ex.links.find((l) => hostOf(l.href) === host && l.href !== page.url && MORE.test(`${l.text} ${l.href}`) && /partner|program|reseller|referral|affiliate|channel/i.test(l.href));
  if (more) {
    try {
      if (await allowedByRobots(more.href)) {
        const p2 = await safeGet(more.href);
        if (p2.ok) text += `\n\nSECOND PAGE (${more.href}):\n${extract(p2.html, p2.url, 3500).text}`;
      }
    } catch { /* the first page alone is enough */ }
  }
  return { text, note: ex.text.length < 300 ? "page has too little text" : "ok" };
}

async function one(row: Row, mode: string): Promise<boolean> {
  const now = new Date().toISOString();
  let proposal: Record<string, unknown> = { verdict: "unreadable" };
  let patch: Record<string, unknown> | null = null;
  try {
    const { text, note } = await readPage(row.program_url);
    if (note !== "ok") proposal = { verdict: "unreadable", note };
    else {
      const a = await askJson<Answer>(SYS, `COMPANY: ${row.company}\nURL: ${row.program_url}\n${text}`);
      if (!a) proposal = { verdict: "unreadable", note: "model gave no answer" };
      else {
        const types = pick(a.program_types, PROGRAM_TYPES);
        const primary = row.program_types.includes(row.primary_type) && types.includes(row.primary_type) ? row.primary_type : (pickOne(a.primary_type, types) ?? types[0] ?? row.primary_type);
        const tiers = list(a.tiers, 12, 60), benefits = list(a.benefits, 8, 90);
        let comm = pick(a.commission_models, COMMISSION_MODELS).filter((c) => c !== "Not published");
        if (!comm.length) comm = ["Not published"];
        const tags = new Set(pick(a.feature_tags, FEATURE_TAGS));
        if (tiers.length >= 2) tags.add("Tiered benefits");
        for (const c of comm) if (c !== "Not published") tags.add(c);
        const conf = Math.max(0, Math.min(100, Math.round(Number(a.confidence) || 0)));
        const isProg = a.is_program_page === true;
        const fields = { program_types: types.length ? types : row.program_types, primary_type: primary, tiers, benefits, feature_tags: FEATURE_TAGS.filter((t) => tags.has(t)), commission_models: comm, requirements: clean(a.requirements, 200) || null };
        proposal = { verdict: isProg ? "program" : "not_program", note: clean(a.verdict_note, 120), confidence: conf, fields };
        // Only pages that are real program pages, read with confidence and giving something to show, change the listing.
        if (mode === "live" && isProg && conf >= 90 && (tiers.length || benefits.length >= 3)) {
          patch = { program_types: fields.program_types, primary_type: fields.primary_type, tiers, benefits, feature_tags: fields.feature_tags, commission_models: comm, ...(fields.requirements ? { requirements: fields.requirements } : {}) };
        }
      }
    }
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("openai_")) throw e;
  }
  const body = { enrich_checked_at: now, enrich_proposal: proposal, ...(patch ?? {}) };
  const r = await db(`programs?id=eq.${row.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(body) });
  return r.ok && !!patch;
}

// Works in small rounds until the time budget is used. Returns how many listings were checked and filled.
export async function fillPrograms(maxMs: number): Promise<{ mode: string; checked: number; filled: number }> {
  const mode = await modeOf();
  if (mode === "off") return { mode, checked: 0, filled: 0 };
  const t0 = Date.now(); let checked = 0, filled = 0;
  while (Date.now() - t0 < maxMs - 30_000) {
    const r = await db("programs?select=id,company,program_url,primary_type,program_types&published=eq.true&tiers=eq.%7B%7D&benefits=eq.%7B%7D&feature_tags=eq.%7B%7D&enrich_checked_at=is.null&program_url=not.is.null&order=id.asc&limit=12");
    const rows: Row[] = r.ok ? await r.json() : [];
    if (!rows.length) break;
    const q = [...rows];
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let c = q.shift(); c; c = q.shift()) { if (await one(c, mode)) filled++; checked++; }
    }));
  }
  return { mode, checked, filled };
}
