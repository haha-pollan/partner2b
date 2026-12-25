// Turns the visitor's filters into a ranked shortlist. Only values stored on the listing count; an empty field is never a "no".
import { chatPrograms, factsOf, type ChatProgram } from "./data";

export type Filters = {
  categories: string[]; types: string[]; who: string[]; regions: string[]; keywords: string[]; names: string[];
  recurring: boolean | null; accepting_new: boolean | null; marketing_support: boolean | null; mdf: boolean | null; deal_registration: boolean | null; free_to_join: boolean | null; min_pct: number | null;
};
export const EMPTY: Filters = { categories: [], types: [], who: [], regions: [], keywords: [], names: [], recurring: null, accepting_new: null, marketing_support: null, mdf: null, deal_registration: null, free_to_join: null, min_pct: null };

export type Hit = { slug: string; company: string; category: string; type: string; facts: [string, string][]; exact: boolean; note: string };

const T = (p: ChatProgram) => (p.terms_public && p.terms ? (p.terms as Record<string, unknown>) : null);
const low = (s: unknown) => String(s ?? "").toLowerCase();

// Which attribute filters the visitor asked for, and how this program does on each: true (states it), false (says the opposite), null (does not publish it)
function attrs(p: ChatProgram, f: Filters): (boolean | null)[] {
  const t = T(p), out: (boolean | null)[] = [];
  const flag = (v: unknown) => (v === true ? true : v === false ? false : null);
  if (f.recurring) out.push(t ? (t.payment === "recurring" ? true : t.payment ? false : null) : (p.commission_models.some((m) => /recurring/i.test(m)) ? true : null));
  if (f.accepting_new) out.push(t && typeof t.accepting === "string" ? ["Open to join", "Application required"].includes(t.accepting) : null);
  if (f.marketing_support) out.push(t ? flag(t.marketing_support) : null);
  if (f.mdf) out.push(t ? flag(t.mdf) : null);
  if (f.deal_registration) out.push(t ? flag(t.deal_registration) : null);
  if (f.free_to_join) out.push(t && typeof t.fees === "string" ? t.fees === "Free to join" : null);
  if (f.min_pct != null) { const c = t?.commission as { pct_max?: number | null } | undefined; out.push(c && typeof c.pct_max === "number" ? c.pct_max >= f.min_pct : null); }
  if (f.who.length) out.push(t && Array.isArray(t.who) && t.who.length ? t.who.some((w) => f.who.includes(String(w))) : null);
  if (f.regions.length) { const r = t && Array.isArray(t.regions) ? (t.regions as string[]) : null; out.push(r && r.length ? r.some((x) => f.regions.includes(x) || x === "Global") : null); }
  return out;
}

export async function searchPrograms(f: Filters, limit = 6): Promise<{ hits: Hit[]; exactCount: number; asked: number; knownCount: number }> {
  const all = await chatPrograms();
  const names = f.names.map(low).filter((n) => n.length > 1);
  const kw = f.keywords.map(low).filter((k) => k.length > 2).slice(0, 6);
  const cats = f.categories.map(low), types = f.types.map(low);
  const asked = [f.recurring, f.accepting_new, f.marketing_support, f.mdf, f.deal_registration, f.free_to_join].filter(Boolean).length + (f.min_pct != null ? 1 : 0) + (f.who.length ? 1 : 0) + (f.regions.length ? 1 : 0);
  const scored: { p: ChatProgram; s: number; exact: boolean; known: number }[] = [];
  for (const p of all) {
    const name = low(p.company);
    let s = 0;
    if (names.length) { if (names.some((n) => name === n || name.includes(n) || n.includes(name))) s += 20; else if (!cats.length && !kw.length && asked === 0) continue; }
    if (cats.length) { if (cats.includes(low(p.product_category))) s += 4; else if (!names.length) continue; }
    if (types.length && types.some((x) => low(p.primary_type).includes(x) || p.program_types.some((y) => low(y).includes(x)))) s += 2;
    if (kw.length) { const hay = low(`${p.company} ${p.product_note ?? ""} ${p.description ?? ""} ${p.product_category}`); s += kw.filter((k) => hay.includes(k)).length; }
    const a = attrs(p, f);
    if (a.some((v) => v === false)) continue;
    const known = a.filter((v) => v === true).length;
    s += known * 3;
    const exact = asked > 0 ? known === asked : true;
    if (asked > 0 && known === 0 && !names.length && !cats.length && !kw.length) continue;
    if (s <= 0 && !names.length) continue;
    scored.push({ p, s: s + (T(p) ? 0.5 : 0), exact, known });
  }
  scored.sort((a, b) => Number(b.exact) - Number(a.exact) || b.s - a.s || a.p.company.localeCompare(b.p.company));
  const exactCount = scored.filter((x) => x.exact).length;
  const knownCount = asked > 0 ? scored.filter((x) => x.known > 0).length : scored.length;
  const hits = scored.slice(0, limit).map(({ p, exact }) => ({
    slug: p.slug, company: p.company, category: p.product_category, type: p.primary_type,
    facts: factsOf(p).slice(0, 6), exact,
    note: exact ? "" : "Does not publish every detail you asked about",
  }));
  return { hits, exactCount, asked, knownCount };
}

// Used when the model is off (spend ceiling reached or an error): plain matching on the visitor's own words.
export async function plainSearch(q: string, limit = 6): Promise<Hit[]> {
  const words = low(q).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !["what", "which", "that", "with", "have", "does", "partner", "program", "programs", "pays", "find", "best"].includes(w)).slice(0, 5);
  if (!words.length) return [];
  const { hits } = await searchPrograms({ ...EMPTY, keywords: words }, limit);
  return hits;
}
