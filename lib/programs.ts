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
  company_updated_at?: string | null;
};

// The publishable key is designed to be public. Row level security in Supabase
// lets it read published programs only.
export const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://lfqtbjlanbrodvvcodjq.supabase.co";
export const KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "sb_publishable_jKho5opr89qNGDzkBUhy_w_gAPZmmQO";

// Pages built from these reads are kept for 7 days and rebuilt on every deploy or admin edit.
// Full row, used on a single program page.
const COLS =
  "id,slug,company,product_note,product_category,program_types,primary_type,commission_models,feature_tags,region,program_url,domain,description,tiers,benefits,verification_status,verified_at,company_description,requirements,how_it_works,no_public_program,company_updated_at";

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
    out.push(...rows.map((r) => ({ ...r, benefits: [], company_description: null, requirements: null, how_it_works: null })));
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
  return rows[0];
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
  return rows.map((r) => ({ ...r, benefits: [], company_description: null, requirements: null, how_it_works: null }));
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
  out.push({ label: p.verification_status === "verified" && p.verified_at ? `Checked ${monthYear(p.verified_at)}` : "Not yet checked", kind: "plain" });
  if (p.no_public_program) out.push({ label: "Terms not published", kind: "plain" });
  return out;
}
