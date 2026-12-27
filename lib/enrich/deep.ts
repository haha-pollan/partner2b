// Second pass over each program's own pages: cookie window, minimum payout, payout schedule, tier requirements,
// onboarding steps and partners named on the page. Reads the main page plus up to three more pages
// of the same site (tiers, benefits, faq, terms). A value is kept only if its quote really appears in the page text.
import { db } from "@/lib/admin/session";
import { allowedByRobots, extract, hostOf, safeGet } from "./fetch";
import { askJson } from "./llm";

export type Row = { id: number; company: string; program_url: string; tiers: string[] | null; extra?: string };
type Q<T> = { value?: T | null; quote?: string } | undefined;
type Answer = {
  cookie_days?: Q<number>; min_payout?: Q<string>; payout_schedule?: Q<string>;
  tier_details?: { name?: string; requirement?: string; quote?: string }[];
  steps?: { text?: string; quote?: string }[];
  partners?: string[];
};

const clean = (s: unknown, n: number) => String(s ?? "").replace(/\s*[—–]\s*/g, ", ").replace(/!/g, ".").replace(/\s+/g, " ").trim().slice(0, n);
const norm = (s: string) => s.toLowerCase().replace(/[\u2018\u2019\u201c\u201d]/g, "'").replace(/[^a-z0-9%$€£.]+/g, " ").trim();

const SYS = `You read the pages of one company's partner program for a directory of B2B partner programs. Use only the text given. Never use the company name or your own knowledge.
For each field give a value and a quote. The quote must be copied word for word from the text, at most 140 characters, and must show the value. If the text does not say it, use null or an empty list. Never guess.
Return JSON:
{"cookie_days":{"value":null,"quote":""},
"min_payout":{"value":"minimum payout amount or threshold, under 80 characters, or null","quote":""},
"payout_schedule":{"value":"when partners are paid, such as monthly or 30 days after the customer pays, under 80 characters, or null","quote":""},
"tier_details":[{"name":"tier name exactly as on the page","requirement":"what a partner must do or reach to be in this tier, under 120 characters","quote":""}],
"steps":[{"text":"one step of how a company joins or gets started, under 110 characters","quote":""}],
"partners":["names of partner companies shown on the page as the program's partners, copied exactly"]}
- cookie_days: the number of days a referral is tracked or credited (cookie or attribution window). A number only.
- tier_details: only tiers with a stated requirement. A requirement is something a partner must do or reach to qualify: revenue or pipeline targets, number of customers or deals, certified staff, training, a vetting step, a signed agreement. Benefits, perks and access ("get roadmap updates", "unlock more benefits") are NOT requirements. Skip tiers without a real requirement.
- steps: 3 to 6 steps in order, only if the page describes how to join or start. Each with its own quote.
- partners: only company names the page presents as its own partners (a partner directory, partner logos or a "our partners" list). Skip customers, case study clients, integrations lists, awards, investors and the company itself. At most 40.
No dashes, no exclamation marks.`;

async function readPages(url: string): Promise<{ text: string; status: string }> {
  if (!(await allowedByRobots(url))) return { text: "", status: "blocked" };
  const page = await safeGet(url);
  if (!page.ok) return { text: "", status: page.status === 404 || page.status === 410 ? "dead_link" : "unreadable" };
  const ex = extract(page.html, page.url, 9000);
  let text = `PAGE 1 ${page.url}\n${ex.title}\n${ex.description}\n${ex.text}`;
  const host = hostOf(page.url);
  const seen = new Set([page.url]);
  const more = ex.links.filter((l) => hostOf(l.href) === host && !seen.has(l.href) && /tier|level|benefit|commission|reward|incentive|faq|terms|how[- ]it[- ]works|get[- ]started|certif|directory|partners|find/i.test(`${l.text} ${l.href}`) && /partner|program|reseller|referral|affiliate|channel|certif/i.test(l.href)).slice(0, 3);
  let n = 2;
  for (const l of more) {
    if (seen.has(l.href)) continue;
    seen.add(l.href);
    try {
      if (!(await allowedByRobots(l.href))) continue;
      const p = await safeGet(l.href);
      if (p.ok) text += `\n\nPAGE ${n++} ${p.url}\n${extract(p.html, p.url, 6000).text}`;
    } catch { /* the pages already read are enough */ }
  }
  return { text, status: ex.text.length < 300 ? "unreadable" : "ok" };
}

export const DEEP_GROUPS: Record<string, string> = { ok: "terms found", no_terms: "page read, no terms", not_program: "judged not a program page", unreadable: "page unreadable" };

export async function deepProgress() {
  const c = async (q: string) => { const r = await db(`programs?select=id&limit=1&${q}`, { headers: { Prefer: "count=exact" } }); return r.ok ? Number((r.headers.get("content-range") || "").split("/")[1]) || 0 : 0; };
  const base = "published=eq.true&no_public_program=not.is.true&program_url=not.is.null";
  const [total, todo, ok, ...left] = await Promise.all([c(`${base}&terms_status=eq.ok`), c(`${base}&terms_status=eq.ok&deep_checked_at=is.null`), c(`${base}&deep_status=eq.ok`), ...Object.keys(DEEP_GROUPS).map((g) => c(`${base}&terms_status=eq.${g}&deep_checked_at=is.null`))]);
  return { total, todo, ok, left: Object.keys(DEEP_GROUPS).map((g, i) => ({ group: g, label: DEEP_GROUPS[g], left: left[i] })) };
}

export async function readDeepFor(row: Row): Promise<void> {
  let status = "unreadable";
  let deep: Record<string, unknown> | null = null;
  try {
    let { text, status: st } = await readPages(row.program_url);
    if (row.extra) { text += `\n\nSUBMITTED BY THE COMPANY (when it differs from the page, the company's own text is the one to use):\n${row.extra}`; if (st !== "ok") st = "ok"; }
    status = st;
    if (st === "ok") {
      const a = await askJson<Answer>(SYS, `COMPANY: ${row.company}\nKNOWN TIERS: ${(row.tiers ?? []).join(", ") || "none"}\n${text}`);
      if (!a) status = "unreadable";
      else {
        const hay = " " + norm(text) + " ";
        const grounded = (q: unknown) => { const n = norm(String(q ?? "")); return n.length >= 4 && hay.includes(n) ? clean(q, 140) : ""; };
        const d: Record<string, unknown> = { v: 2 };
        const ev: Record<string, string> = {};
        const days = Number(a.cookie_days?.value), cq = grounded(a.cookie_days?.quote);
        if (cq && Number.isFinite(days) && days > 0 && days <= 1000 && new RegExp(`(^|[^0-9])${days}([^0-9]|$)`).test(cq)) { d.cookie_days = days; ev.cookie_days = cq; }
        for (const k of ["min_payout", "payout_schedule"] as const) {
          const f = a[k]; const q = grounded(f?.quote); const v = clean(f?.value, 100);
          if (q && v) { d[k] = v; ev[k] = q; }
        }
        const td = (a.tier_details ?? []).map((t) => ({ name: clean(t.name, 60), requirement: clean(t.requirement, 120), q: grounded(t.quote) })).filter((t) => t.name && t.requirement && t.q).slice(0, 8);
        if (td.length) { d.tier_details = td.map((t) => ({ name: t.name, requirement: t.requirement })); ev.tier_details = td.map((t) => t.q).join(" | ").slice(0, 600); }
        const sp = (a.steps ?? []).map((s) => ({ text: clean(s.text, 110), q: grounded(s.quote) })).filter((s) => s.text && s.q).slice(0, 6);
        if (sp.length >= 3) { d.steps = sp.map((s) => s.text); ev.steps = sp.map((s) => s.q).join(" | ").slice(0, 800); }
        const pn = [...new Set((a.partners ?? []).map((x) => clean(x, 60)).filter((x) => x.length >= 2 && hay.includes(" " + norm(x) + " ") && norm(x) !== norm(row.company)))].slice(0, 40);
        if (pn.length >= 3) d.partners = pn;
        if (Object.keys(d).length > 1) { deep = { ...d, evidence: ev }; status = "ok"; } else status = "nothing_new";
      }
    }
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("openai_")) throw e;
  }
  await db(`programs?id=eq.${row.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ deep, deep_status: status, deep_checked_at: new Date().toISOString() }) });
}

// Reads programs in small rounds until the time budget or the limit is used.
export async function fillDeep(maxMs: number, limit = 100000, group = "ok"): Promise<{ checked: number }> {
  const t0 = Date.now(); let checked = 0;
  while (Date.now() - t0 < maxMs - 50_000 && checked < limit) {
    const take = Math.min(18, limit - checked);
    const r = await db(`programs?select=id,company,program_url,tiers&published=eq.true&no_public_program=not.is.true&program_url=not.is.null&terms_status=eq.${group in DEEP_GROUPS ? group : "ok"}&deep_checked_at=is.null&order=id.desc&limit=${take}`);
    const rows: Row[] = r.ok ? await r.json() : [];
    if (!rows.length) break;
    const q = [...rows];
    await Promise.all(Array.from({ length: 6 }, async () => { for (let c = q.shift(); c; c = q.shift()) { await readDeepFor(c); checked++; } }));
  }
  return { checked };
}
