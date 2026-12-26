// Sorts the listings the first read judged "not a program page": does the company really run a program that outside
// companies or people can join? Saves a verdict and a short reason on each listing (enrich_proposal.classify). Changes nothing else.
import { db } from "@/lib/admin/session";
import { allowedByRobots, extract, hostOf, safeGet } from "./fetch";
import { askJson } from "./llm";

type Row = { id: number; company: string; program_url: string; enrich_proposal: Record<string, unknown> | null };
type Ans = { verdict?: string; reason?: string; quote?: string; better_url?: string };
export const VERDICTS = ["program", "hub_only", "integrations", "not_program"];
const clean = (s: unknown, n: number) => String(s ?? "").replace(/\s*[—–]\s*/g, ", ").replace(/!/g, ".").replace(/\s+/g, " ").trim().slice(0, n);

const SYS = `You decide what one web page is, for a directory of B2B partner programs. Use only the page text and links given.
Return JSON: {"verdict":"program|hub_only|integrations|not_program","reason":"under 100 characters","quote":"short quote copied word for word from the page, at most 120 characters","better_url":"a link copied exactly from LINKS or empty"}
- program: the company itself invites outside companies or people to join a partner, reseller, referral, affiliate, agency, channel or integration-developer program, and the page says how or why to join.
- hub_only: the page lists or shows partners or partnerships but has no way to join (a partner finder, a news item about a partnership, a locator).
- integrations: a list of integrations, apps or a marketplace, with no program for outside companies.
- not_program: anything else (homepage, product, service, blog post, calculator).
- better_url: only if this page is not a program but a link in LINKS clearly leads to the company's real join page (for example "Become a partner", "Affiliate program"). Otherwise empty.
No dashes, no exclamation marks.`;

// "doubtful": the first read judged the link not a program page. "thin": the listing passed the first read but has no tiers, benefits,
// steps or commission, which usually means the link is a reseller finder, a customer page or a hub and not a real program page.
const GROUPS: Record<string, string> = {
  doubtful: "terms_status=eq.not_program",
  thin: "terms_status=in.(ok,no_terms)&company_updated_at=is.null&and=(or(tiers.is.null,tiers.eq.{}),or(benefits.is.null,benefits.eq.{}),or(how_it_works.is.null,how_it_works.eq.{}),terms->commission.is.null)",
};
const base = "published=eq.true&no_public_program=not.is.true&program_url=not.is.null";

export async function classifyProgress() {
  const c = async (q: string) => { const r = await db(`programs?select=id&limit=1&${base}&${q}`, { headers: { Prefer: "count=exact" } }); return r.ok ? Number((r.headers.get("content-range") || "").split("/")[1]) || 0 : 0; };
  const [doubtful, doubtfulLeft, thin, thinLeft] = await Promise.all([c(GROUPS.doubtful), c(`${GROUPS.doubtful}&enrich_proposal->classify=is.null`), c(GROUPS.thin), c(`${GROUPS.thin}&enrich_proposal->classify=is.null`)]);
  return { total: doubtful + thin, todo: doubtfulLeft + thinLeft, done: doubtful + thin - doubtfulLeft - thinLeft, doubtfulLeft, thin, thinLeft };
}

// Checks one link before a listing goes live. Returns the link to publish with, or null when the page is not a real program page.
export async function checkProgramLink(company: string, url: string): Promise<{ ok: boolean; url: string; verdict: string; reason: string }> {
  try {
    if (!(await allowedByRobots(url))) return { ok: false, url, verdict: "unreadable", reason: "Blocked by robots.txt" };
    const page = await safeGet(url);
    if (!page.ok) return { ok: false, url, verdict: "unreadable", reason: page.status === 404 || page.status === 410 ? "Link is dead" : "Page could not be read" };
    const ex = extract(page.html, page.url, 6000);
    const links = ex.links.filter((l) => hostOf(l.href) === hostOf(page.url));
    const linkSet = new Set(links.map((l) => l.href));
    const a = await askJson<Ans>(SYS, `COMPANY: ${company}\nURL: ${page.url}\nTITLE: ${ex.title}\nPAGE TEXT:\n${ex.text}\n\nLINKS (text | url):\n${links.map((l) => `${l.text} | ${l.href}`).join("\n").slice(0, 8000)}`);
    if (!a || !VERDICTS.includes(String(a.verdict))) return { ok: false, url, verdict: "unreadable", reason: "Could not be sorted" };
    if (a.verdict === "program") return { ok: true, url, verdict: "program", reason: clean(a.reason, 100) };
    const better = a.better_url && linkSet.has(String(a.better_url)) ? String(a.better_url) : "";
    return { ok: false, url: better || url, verdict: String(a.verdict), reason: clean(a.reason, 100) };
  } catch { return { ok: false, url, verdict: "unreadable", reason: "Check failed" }; }
}

async function one(row: Row): Promise<Record<string, unknown>> {
  let out: Record<string, unknown> = { verdict: "unreadable", reason: "Page could not be read" };
  try {
    if (await allowedByRobots(row.program_url)) {
      const page = await safeGet(row.program_url);
      if (page.ok) {
        const ex = extract(page.html, page.url, 6000);
        const links = ex.links.filter((l) => hostOf(l.href) === hostOf(page.url));
        const linkSet = new Set(links.map((l) => l.href));
        const a = await askJson<Ans>(SYS, `COMPANY: ${row.company}\nURL: ${page.url}\nTITLE: ${ex.title}\nPAGE TEXT:\n${ex.text}\n\nLINKS (text | url):\n${links.map((l) => `${l.text} | ${l.href}`).join("\n").slice(0, 8000)}`);
        if (a && VERDICTS.includes(String(a.verdict))) {
          const better = a.better_url && linkSet.has(String(a.better_url)) ? String(a.better_url) : "";
          out = { verdict: a.verdict, reason: clean(a.reason, 100), quote: clean(a.quote, 120), better_url: better };
        }
      } else out = { verdict: "unreadable", reason: page.status === 404 || page.status === 410 ? "Link is dead" : "Page could not be read" };
    } else out = { verdict: "unreadable", reason: "Blocked by robots.txt" };
  } catch (e) { if (e instanceof Error && e.message.startsWith("openai_")) throw e; }
  await db(`programs?id=eq.${row.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ enrich_proposal: { ...(row.enrich_proposal ?? {}), classify: out } }) });
  return out;
}

export async function classifyLinks(maxMs: number, limit = 100000, group = "thin"): Promise<{ checked: number }> {
  const t0 = Date.now(); let checked = 0;
  while (Date.now() - t0 < maxMs - 40_000 && checked < limit) {
    const r = await db(`programs?select=id,company,program_url,enrich_proposal&${base}&${GROUPS[group] ?? GROUPS.thin}&enrich_proposal->classify=is.null&order=id.asc&limit=${Math.min(18, limit - checked)}`);
    const rows: Row[] = r.ok ? await r.json() : [];
    if (!rows.length) break;
    const q = [...rows];
    await Promise.all(Array.from({ length: 6 }, async () => { for (let c = q.shift(); c; c = q.shift()) { await one(c); checked++; } }));
  }
  return { checked };
}

// Acts on the verdicts without anyone pressing a button: a better join link on the same site replaces the link once (terms and
// deep data are then read again from it); anything else that is not a real program page is unpublished (the row stays).
export async function applyVerdicts(): Promise<{ swapped: number; unpublished: number }> {
  const r = await db(`programs?select=id,enrich_proposal&published=eq.true&no_public_program=not.is.true&enrich_proposal->classify->>verdict=in.(hub_only,not_program,integrations)&limit=300`);
  const rows: { id: number; enrich_proposal: { classify?: { better_url?: string }; swapped?: boolean } | null }[] = r.ok ? await r.json() : [];
  let swapped = 0, unpublished = 0;
  for (const x of rows) {
    const better = x.enrich_proposal?.classify?.better_url ?? "";
    const { classify: _c, ...rest } = (x.enrich_proposal ?? {}) as Record<string, unknown>;
    void _c;
    if (better && !x.enrich_proposal?.swapped) {
      await db(`programs?id=eq.${x.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ program_url: better, terms_status: null, terms_checked_at: null, terms: null, terms_public: false, deep: null, deep_status: null, deep_checked_at: null, enrich_proposal: { ...rest, swapped: true } }) });
      swapped++;
    } else {
      await db(`programs?id=eq.${x.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ published: false }) });
      unpublished++;
    }
  }
  return { swapped, unpublished };
}


// Live listings flagged "no public program": every read step skips them, so they sit thin. Each link is opened and sorted.
// A real program page: the flag is cleared and the listing is read in full (the nightly fill does the reading). A better link on
// the same site is swapped in the same way. Anything else is unpublished (the row stays, so it can be restored).
export async function recheckNoPublic(maxMs: number): Promise<{ checked: number; kept: number; unpublished: number; left: number }> {
  const t0 = Date.now(); let checked = 0, kept = 0, unpublished = 0;
  const reset = { no_public_program: false, terms_status: null, terms_checked_at: null, terms: null, terms_public: false, deep: null, deep_status: null, deep_checked_at: null };
  while (Date.now() - t0 < maxMs - 40_000) {
    const r = await db("programs?select=id,company,program_url,enrich_proposal&published=eq.true&no_public_program=is.true&program_url=not.is.null&enrich_proposal->>nopublic_checked=is.null&order=id.desc&limit=18");
    const rows: Row[] = r.ok ? await r.json() : [];
    if (!rows.length) break;
    const q = [...rows];
    await Promise.all(Array.from({ length: 8 }, async () => {
      for (let c = q.shift(); c; c = q.shift()) {
        const v = await one(c);
        const ep = { ...(c.enrich_proposal ?? {}), classify: v, nopublic_checked: true };
        const good = v.verdict === "program";
        const better = typeof v.better_url === "string" ? v.better_url : "";
        if (good || better) {
          await db(`programs?id=eq.${c.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...reset, ...(good ? {} : { program_url: better }), enrich_proposal: ep }) });
          kept++;
        } else {
          await db(`programs?id=eq.${c.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ published: false, enrich_proposal: ep }) });
          unpublished++;
        }
        checked++;
      }
    }));
  }
  const c = await db("programs?select=id&limit=1&published=eq.true&no_public_program=is.true&enrich_proposal->>nopublic_checked=is.null", { headers: { Prefer: "count=exact" } });
  return { checked, kept, unpublished, left: c.ok ? Number((c.headers.get("content-range") || "").split("/")[1]) || 0 : 0 };
}

// Live listings whose page could not be read (unreadable, blocked, dead link) have no data behind them. They get one more read;
// if the second read also fails they are unpublished (the row stays). Nothing goes live or stays live without readable data.
export async function settleUnreadable(): Promise<{ retried: number; unpublished: number }> {
  const r = await db("programs?select=id,enrich_proposal,terms_status&published=eq.true&terms_status=in.(unreadable,blocked,dead_link)&limit=400");
  const rows: { id: number; enrich_proposal: Record<string, unknown> | null }[] = r.ok ? await r.json() : [];
  let retried = 0, unpublished = 0;
  for (const x of rows) {
    const ep = x.enrich_proposal ?? {};
    if (!ep.retried) {
      await db(`programs?id=eq.${x.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ terms_status: null, terms_checked_at: null, enrich_proposal: { ...ep, retried: true } }) });
      retried++;
    } else {
      await db(`programs?id=eq.${x.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ published: false }) });
      unpublished++;
    }
  }
  return { retried, unpublished };
}
