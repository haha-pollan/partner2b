import { normType, TYPE_CONSULTING, OLD_TYPE_SERVICES } from "@/lib/formsConfig";
export type Program = {
  id: number;
  slug: string;
  company: string;
  product_note: string | null;
  product_category: string;
  program_types: string[];
  primary_type: string;
  commission_models: string[];
  feature_tags: string[];
  region: string;
  program_url: string;
  domain: string | null;
  description: string | null;
  tiers: string[];
  benefits: string[];
  verification_status: string;
  verified_at: string | null;
  company_description: string | null;
  requirements: string | null;
  how_it_works: string[] | null;
  no_public_program: boolean;
  company_updated_at?: string | null
  terms?: Record<string, unknown> | null
  terms_public?: boolean;
  deep?: Record<string, unknown> | null;
};

// The publishable key is designed to be public. Row level security in Supabase
// lets it read published programs only.
export const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://lfqtbjlanbrodvvcodjq.supabase.co";
export const KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "sb_publishable_jKho5opr89qNGDzkBUhy_w_gAPZmmQO";

// Pages built from these reads are kept for 7 days and rebuilt on every deploy or admin edit.
// Full row, used on a single program page.
const COLS =
  "id,slug,company,product_note,product_category,program_types,primary_type,commission_models,feature_tags,region,program_url,domain,description,tiers,benefits,verification_status,verified_at,company_description,requirements,how_it_works,no_public_program,company_updated_at,terms,terms_public,deep";

// Lists need much less than a program page. The long fields below are left out of the
// list query (and filled with empty values), which keeps the cached payload small.
const LIST_COLS =
  "id,slug,company,product_note,product_category,program_types,primary_type,commission_models,feature_tags,region,program_url,domain,description,tiers,verification_status,verified_at,no_public_program";

type ListRow = Omit<Program, "benefits" | "company_description" | "requirements" | "how_it_works">;

// Supabase returns at most 1000 rows per request, so read the programs in pages of 1000 until a page is short.
export async function getPrograms(): Promise<Program[]> {
  const out: Program[] = [];
  for (let off = 0; off < 20_000; off += 1000) {
    const res = await fetch(`${URL}/rest/v1/programs?select=${LIST_COLS}&published=eq.true&order=company.asc,id.asc&limit=1000&offset=${off}`, {
      headers: { apikey: KEY },
      next: { revalidate: 604800, tags: ["programs"] },
    });
    if (!res.ok) throw new Error(`Supabase error ${res.status}`);
    const rows = (await res.json()) as ListRow[];
    out.push(...rows.map((r) => ({ ...r, program_types: r.program_types.map(normType), primary_type: normType(r.primary_type), benefits: [], company_description: null, requirements: null, how_it_works: null })));
    if (rows.length < 1000) break;
  }
  return out;
}

// One program with every field, for its own page.
export async function getProgram(slug: string): Promise<Program | undefined> {
  const res = await fetch(`${URL}/rest/v1/programs?select=${COLS}&published=eq.true&slug=eq.${encodeURIComponent(slug)}&limit=1`, {
    headers: { apikey: KEY },
    next: { revalidate: 604800, tags: ["programs"] },
  });
  if (!res.ok) throw new Error(`Supabase error ${res.status}`);
  const rows = (await res.json()) as Program[];
  const row = rows[0];
  return row ? { ...row, program_types: row.program_types.map(normType), primary_type: normType(row.primary_type) } : row;
}

// The first 3 other programs in the same category, in the same order the full list uses
// (company, then id). Asks Supabase for 3 rows instead of downloading every program.
export async function getRelated(category: string, excludeId: number, n = 3): Promise<Program[]> {
  const res = await fetch(
    `${URL}/rest/v1/programs?select=${LIST_COLS}&published=eq.true&product_category=eq.${encodeURIComponent(category)}&id=neq.${excludeId}&order=company.asc,id.asc&limit=${n}`,
    { headers: { apikey: KEY }, next: { revalidate: 604800, tags: ["programs"] } },
  );
  if (!res.ok) throw new Error(`Supabase error ${res.status}`);
  const rows = (await res.json()) as ListRow[];
  return rows.map((r) => ({ ...r, program_types: r.program_types.map(normType), primary_type: normType(r.primary_type), benefits: [], company_description: null, requirements: null, how_it_works: null }));
}

export function commissionLabel(p: Program): string {
  const m = p.commission_models.filter((x) => x !== "Not published");
  return m.length ? m.join(", ") : "Not published";
}

export function verifiedLabel(p: Program): string {
  if (p.verification_status === "verified" && p.verified_at) {
    return new Date(p.verified_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  }
  return "Not yet";
}

const monthYear = (d: string) => new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

// Tags shown on a listing page. "company" is the strong one: the terms came from the company itself.
export function listingTags(p: Program): { label: string; kind: "company" | "plain" }[] {
  const out: { label: string; kind: "company" | "plain" }[] = [];
  // Every listing shows where its terms come from and whether we checked the official page
  out.push(p.company_updated_at
    ? { label: `Updated by the company, ${monthYear(p.company_updated_at)}`, kind: "company" }
    : { label: "Compiled from public sources", kind: "plain" });
  out.push({ label: p.verified_at ? `Checked ${monthYear(p.verified_at)}` : "Not yet checked", kind: "plain" });
  if (p.no_public_program) out.push({ label: "Terms not published", kind: "plain" });
  return out;
}

// Key terms read from the program's official page. Only values backed by a quote on that page are stored.
export function termRows(p: Program): [string, string][] {
  const t = p.terms_public ? p.terms : null;
  if (!t) return [];
  const yn = (v: unknown) => (v === true ? "Yes" : v === false ? "No" : "");
  const out: [string, string][] = [];
  const c = t.commission as { text?: string } | undefined;
  const pay = ({ recurring: "recurring", one_time: "one time", limited: "for a limited period" } as Record<string, string>)[String(t.payment)] ?? "";
  const dur = typeof t.duration === "string" ? t.duration : "";
  const rate = [c?.text, pay && !/recurring|one.?time|limited/i.test(c?.text ?? "") ? pay : "", dur && !(c?.text ?? "").includes(dur) ? dur : ""].filter(Boolean).join(", ");
  if (rate) out.push(["Commission rate", rate]);
  if (typeof t.accepting === "string") out.push(["New partners", t.accepting]);
  if (Array.isArray(t.who) && t.who.length) out.push(["Who can join", t.who.join(", ")]);
  if (Array.isArray(t.regions) && t.regions.length) out.push(["Regions accepted", t.regions.join(", ")]);
  if (yn(t.marketing_support)) out.push(["Marketing support", yn(t.marketing_support)]);
  if (yn(t.mdf)) out.push(["MDF", yn(t.mdf)]);
  if (yn(t.deal_registration)) out.push(["Deal registration", yn(t.deal_registration)]);
  if (typeof t.payout === "string") out.push(["Payout", t.payout]);
  if (typeof t.fees === "string") out.push(["Joining", t.fees]);
  return out;
}

// A listing with nothing beyond its description: no tiers, benefits, steps or published terms. These stay on the site
// but are kept out of search and the sitemap until real details are added.
export const isThin = (p: Program): boolean =>
  !p.no_public_program && !p.tiers.length && !(p.benefits?.length) && !(p.how_it_works?.length) && !p.terms_public && !p.company_updated_at;

export async function thinSlugs(): Promise<Set<string>> {
  const out = new Set<string>();
  const f = "published=eq.true&no_public_program=not.is.true&terms_public=is.false&company_updated_at=is.null&and=(or(tiers.is.null,tiers.eq.{}),or(benefits.is.null,benefits.eq.{}),or(how_it_works.is.null,how_it_works.eq.{}))";
  for (let off = 0; off < 20_000; off += 1000) {
    const res = await fetch(`${URL}/rest/v1/programs?select=slug&${f}&order=id.asc&limit=1000&offset=${off}`, { headers: { apikey: KEY }, next: { revalidate: 604800, tags: ["programs"] } });
    if (!res.ok) return new Set();
    const rows = (await res.json()) as { slug: string }[];
    rows.forEach((r) => out.add(r.slug));
    if (rows.length < 1000) break;
  }
  return out;
}


// Counts for the "how it compares" block: how many programs in a category publish tiers, recurring commission or a percentage rate.
// Terms counts only cover programs whose official page we have read, so they are labelled as "state" or "publish".
export type CategoryStats = { total: number; tiers: number; recurring: number; pct: number };
async function countOf(filter: string): Promise<number> {
  const res = await fetch(`${URL}/rest/v1/programs?select=id&published=eq.true&${filter}&limit=1`, {
    method: "HEAD",
    headers: { apikey: KEY, Prefer: "count=exact" },
    next: { revalidate: 604800, tags: ["programs"] },
  });
  if (!res.ok) return 0;
  const m = /\/(\d+)$/.exec(res.headers.get("content-range") ?? "");
  return m ? Number(m[1]) : 0;
}
export async function getCategoryStats(category: string): Promise<CategoryStats> {
  const c = `product_category=eq.${encodeURIComponent(category)}&no_public_program=not.is.true`;
  const [total, tiers, recurring, pct] = await Promise.all([
    countOf(c),
    countOf(`${c}&and=(tiers.not.is.null,tiers.neq.{})`),
    countOf(`${c}&terms_public=is.true&terms->>payment=eq.recurring`),
    countOf(`${c}&terms_public=is.true&terms->commission->>pct_min=not.is.null`),
  ]);
  return { total, tiers, recurring, pct };
}

// Up to 3 similar programs: same category and program type first, programs with read terms before the rest.
export async function getSimilar(p: Program, n = 3): Promise<Program[]> {
  const cols = `${LIST_COLS},terms,terms_public`;
  const base = `${URL}/rest/v1/programs?select=${cols}&published=eq.true&no_public_program=not.is.true&product_category=eq.${encodeURIComponent(p.product_category)}&id=neq.${p.id}`;
  const order = "&order=terms_public.desc.nullslast,company.asc,id.asc";
  const get = async (extra: string, lim: number) => {
    const res = await fetch(`${base}${extra}${order}&limit=${lim}`, { headers: { apikey: KEY }, next: { revalidate: 604800, tags: ["programs"] } });
    if (!res.ok) return [] as Program[];
    return ((await res.json()) as ListRow[]).map((r) => ({ ...r, program_types: r.program_types.map(normType), primary_type: normType(r.primary_type), benefits: [], company_description: null, requirements: null, how_it_works: null }));
  };
  const same = await get(`&primary_type=in.(${encodeURIComponent(p.primary_type === TYPE_CONSULTING ? `"${TYPE_CONSULTING}","${OLD_TYPE_SERVICES}"` : `"${p.primary_type}"`)})`, n);
  if (same.length >= n) return same;
  const ids = new Set(same.map((r) => r.id));
  const more = (await get("", n + same.length)).filter((r) => !ids.has(r.id));
  return [...same, ...more].slice(0, n);
}
