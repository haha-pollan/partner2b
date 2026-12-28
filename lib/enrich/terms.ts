// Reads each directory program's own page and fills in its key terms: commission, recurring, regions, who can join, deal registration, MDF and more.
// A value is kept only if the model also gives a short quote and that quote really appears in the page text. Anything else stays empty ("not stated").
// Nothing is shown on the public site until staff press "Show terms on listings" (terms_public).
import { db } from "@/lib/admin/session";
import { allowedByRobots, extract, hostOf, safeGet } from "./fetch";
import { askJson } from "./llm";
import { REGIONS } from "./vocab";

export const WHO = ["Agencies", "Consultants", "Resellers", "MSPs", "System integrators", "Technology partners", "Individuals and creators", "Companies"];
const ACCEPT = ["Open to join", "Application required", "Invitation only", "Closed"];
const FEES = ["Free to join", "Paid", "Certification required"];
const YN = ["yes", "no"];

export type Row = { id: number; company: string; program_url: string; enrich_proposal: Record<string, unknown> | null; extra?: string };
type Fld<T> = { value?: T | null; quote?: string } | undefined;
type Answer = {
  is_program_page?: boolean;
  commission?: { text?: string; pct_min?: number | null; pct_max?: number | null; quote?: string };
  payment?: Fld<string>; duration?: Fld<string>; regions?: Fld<string[]>; accepting?: Fld<string>;
  marketing_support?: Fld<string>; mdf?: Fld<string>; deal_registration?: Fld<string>; who?: Fld<string[]>; payout?: Fld<string>; fees?: Fld<string>;
};

const clean = (s: unknown, n: number) => String(s ?? "").replace(/\s*[—–]\s*/g, ", ").replace(/!/g, ".").replace(/\s+/g, " ").trim().slice(0, n);
const norm = (s: string) => s.toLowerCase().replace(/[\u2018\u2019\u201c\u201d]/g, "'").replace(/[^a-z0-9%$€£.]+/g, " ").trim();

const SYS = `You read the partner program page of one company for a directory of B2B partner programs. Use only the page text given. Never use the company name or your own knowledge.
For every field give a "value" and a "quote". The quote must be copied word for word from the page text, at most 140 characters, and must show the value. If the page does not say it, use value null and quote "". Never guess. Never answer "no" unless the page says so in so many words.
Return JSON:
{"is_program_page":true,
"commission":{"text":"short plain description such as 30% recurring or 10 to 20% of first-year revenue","pct_min":null,"pct_max":null,"quote":""},
"payment":{"value":"recurring|one_time|limited|null","quote":""},
"duration":{"value":"how long commission is paid, such as 12 months or lifetime, or null","quote":""},
"regions":{"value":[],"quote":""},
"accepting":{"value":"one of ${JSON.stringify(ACCEPT)} or null","quote":""},
"marketing_support":{"value":"yes|no|null","quote":""},
"mdf":{"value":"yes|no|null","quote":""},
"deal_registration":{"value":"yes|no|null","quote":""},
"who":{"value":[],"quote":""},
"payout":{"value":"payment timing or minimum payout or tracking window, under 100 characters, or null","quote":""},
"fees":{"value":"one of ${JSON.stringify(FEES)} or null","quote":""}}
- is_program_page: true only if the company itself runs a program here for outside companies or people to join (partner, reseller, referral, affiliate, integration, channel or agency program).
- commission: pct_min and pct_max only if the page gives a percentage. A flat fee goes in text only.
- payment: recurring if paid again on renewals or monthly payments, one_time for a single payment, limited if paid only for a set period.
- regions: from ${JSON.stringify(REGIONS)}. Only where the page says partners or customers are accepted or served. Worldwide or global means ["Global"].
- who: from ${JSON.stringify(WHO)}.
- marketing_support: yes if the page offers co-marketing, marketing assets, campaigns or marketing resources for partners.
- mdf: yes only if market development funds or co-op funds are mentioned.
No dashes, no exclamation marks.`;

type Page = { text: string; status: string };
async function readPage(url: string): Promise<Page> {
  if (!(await allowedByRobots(url))) return { text: "", status: "blocked" };
  const page = await safeGet(url);
  if (!page.ok) return { text: "", status: page.status === 404 || page.status === 410 ? "dead_link" : "unreadable" };
  const ex = extract(page.html, page.url, 9000);
  let text = `TITLE: ${ex.title}\nDESCRIPTION: ${ex.description}\nPAGE TEXT:\n${ex.text}`;
  const host = hostOf(page.url);
  const more = ex.links.find((l) => hostOf(l.href) === host && l.href !== page.url && /benefit|tier|level|commission|reward|incentive|faq|terms|how[- ]it[- ]works/i.test(`${l.text} ${l.href}`) && /partner|program|reseller|referral|affiliate|channel/i.test(l.href));
  if (more) {
    try {
      if (await allowedByRobots(more.href)) {
        const p2 = await safeGet(more.href);
        if (p2.ok) text += `\n\nSECOND PAGE:\n${extract(p2.html, p2.url, 5000).text}`;
      }
    } catch { /* first page alone is enough */ }
  }
  return { text, status: ex.text.length < 300 ? "unreadable" : "ok" };
}

export async function termsProgress() {
  const c = async (q: string) => { const r = await db(`programs?select=id&limit=1&${q}`, { headers: { Prefer: "count=exact" } }); return r.ok ? Number((r.headers.get("content-range") || "").split("/")[1]) || 0 : 0; };
  const base = "published=eq.true&no_public_program=not.is.true&program_url=not.is.null";
  const [total, todo, ok, dead, shown] = await Promise.all([
    c(base), c(`${base}&terms_checked_at=is.null`), c(`${base}&terms_status=eq.ok`), c(`${base}&terms_status=eq.dead_link`), c(`${base}&terms_public=eq.true`),
  ]);
  return { total, todo, ok, dead, shown };
}

export async function readTermsFor(row: Row): Promise<void> {
  let status = "unreadable";
  let terms: Record<string, unknown> | null = null;
  const evidence: Record<string, string> = {};
  try {
    let { text, status: st } = await readPage(row.program_url);
    // What the company itself wrote when it submitted the program counts as a source, with the page.
    if (row.extra) { text += `\n\nSUBMITTED BY THE COMPANY (when it differs from the page, the company's own text is the one to use):\n${row.extra}`; if (st !== "ok") st = "ok"; }
    status = st;
    if (st === "ok") {
      const a = await askJson<Answer>(SYS, `COMPANY: ${row.company}\nURL: ${row.program_url}\n${text}`);
      if (!a) status = "unreadable";
      else if (a.is_program_page !== true) status = "not_program";
      else {
        const hay = " " + norm(text) + " ";
        const grounded = (q: unknown) => { const n = norm(String(q ?? "")); return n.length >= 4 && hay.includes(n) ? clean(q, 140) : ""; };
        const t: Record<string, unknown> = { v: 1 };
        const c = a.commission;
        const cq = grounded(c?.quote);
        if (cq && clean(c?.text, 120)) {
          const lo = Number(c?.pct_min), hi = Number(c?.pct_max);
          const inQuote = (n: number) => Number.isFinite(n) && n > 0 && n <= 100 && new RegExp(`(^|[^0-9.])${n}(\\.0+)?\\s*%`).test(cq);
          t.commission = { text: clean(c?.text, 120), pct_min: inQuote(lo) ? lo : null, pct_max: inQuote(hi) ? hi : inQuote(lo) ? lo : null };
          evidence.commission = cq;
        }
        const take = <T,>(k: keyof Answer, pickV: (v: unknown) => T | null) => {
          const f = a[k] as Fld<unknown>; const q = grounded(f?.quote); const v = q ? pickV(f?.value) : null;
          if (q && v !== null) { t[k as string] = v; evidence[k as string] = q; }
        };
        const oneOf = (list: string[]) => (v: unknown) => (list.includes(String(v)) ? String(v) : null);
        const many = (list: string[]) => (v: unknown) => { const o = (Array.isArray(v) ? v : []).map(String).filter((x) => list.includes(x)); return o.length ? o : null; };
        take("payment", oneOf(["recurring", "one_time", "limited"]));
        take("duration", (v) => clean(v, 60) || null);
        take("regions", many(REGIONS));
        take("accepting", oneOf(ACCEPT));
        take("marketing_support", (v) => (YN.includes(String(v)) ? String(v) === "yes" : null));
        take("mdf", (v) => (YN.includes(String(v)) ? String(v) === "yes" : null));
        take("deal_registration", (v) => (YN.includes(String(v)) ? String(v) === "yes" : null));
        take("who", many(WHO));
        take("payout", (v) => clean(v, 100) || null);
        take("fees", oneOf(FEES));
        if (Object.keys(t).length > 1) { terms = t; status = "ok"; } else status = "no_terms";
      }
    }
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("openai_")) throw e;
  }
  const proposal = { ...(row.enrich_proposal ?? {}), terms_evidence: evidence };
  await db(`programs?id=eq.${row.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ terms, terms_status: status, terms_public: status === "ok", terms_checked_at: new Date().toISOString(), ...(Object.keys(evidence).length ? { enrich_proposal: proposal } : {}) }) });
}

// Works in small rounds until the time budget is used. Returns how many programs were read.
export async function fillTerms(maxMs: number): Promise<{ checked: number; slow: number }> {
  const t0 = Date.now(); let checked = 0, slow = 0;
  // One stuck page must never hold up the others: each read gets 50 seconds, then it is skipped and tried again next time.
  const guarded = (c: Row) => Promise.race([readTermsFor(c).then(() => true), new Promise<boolean>((res) => setTimeout(() => res(false), 50_000))]);
  const seen = new Set<number>();
  while (Date.now() - t0 < maxMs - 60_000) {
    const r = await db("programs?select=id,company,program_url,enrich_proposal&published=eq.true&no_public_program=not.is.true&program_url=not.is.null&terms_checked_at=is.null&order=id.desc&limit=40");
    const rows: Row[] = (r.ok ? await r.json() : []).filter((x: Row) => !seen.has(x.id));
    if (!rows.length) break;
    rows.forEach((x) => seen.add(x.id));
    const q = [...rows];
    await Promise.all(Array.from({ length: 10 }, async () => { for (let c = q.shift(); c; c = q.shift()) { if (Date.now() - t0 > maxMs - 60_000) return; if (await guarded(c)) checked++; else slow++; } }));
  }
  return { checked, slow };
}
