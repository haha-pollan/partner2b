// Programs that came in through the public form: read again with the company's own submission text as an extra source,
// so what the company told us reaches the page (tiers, discounts, benefits) next to what its website says.
import { db } from "@/lib/admin/session";
import { readDeepFor } from "./deep";
import { readTermsFor } from "./terms";

type Sub = { id: number; company: string; program_url: string | null; details: string | null; listing: unknown; company_description: string | null; how_it_works: string | null; requirements: string | null };

const hostOf = (u: string | null) => { try { return new URL(u ?? "").host.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export async function rereadSubmitted(maxMs: number, limit = 200): Promise<{ done: number; left: number }> {
  const t0 = Date.now();
  const r = await db("submissions?kind=eq.submit&status=in.(added,in_review)&select=id,company,program_url,details,listing,company_description,how_it_works,requirements&order=id.asc&limit=400");
  const subs: Sub[] = r.ok ? await r.json() : [];
  let done = 0, left = 0;
  for (const s of subs) {
    const extra = [s.company_description && `About the company: ${s.company_description}`, s.details, s.how_it_works && `How it works: ${s.how_it_works}`, s.requirements && `Requirements: ${s.requirements}`, s.listing ? JSON.stringify(s.listing) : ""].filter(Boolean).join("\n").slice(0, 4000);
    if (extra.length < 40) continue;
    const dom = hostOf(s.program_url);
    const q = `programs?select=id,company,program_url,tiers,enrich_proposal,company_description&or=(slug.eq.${encodeURIComponent(slugOf(s.company))},company.ilike.${encodeURIComponent(s.company.replace(/[(),*]/g, " ").trim())}${dom ? `,domain.eq.${encodeURIComponent(dom)}` : ""})&limit=1`;
    const pr = await db(q);
    const p = pr.ok ? (await pr.json())[0] : null;
    if (!p) continue;
    // What the company wrote about itself goes onto the page as it is, whenever the page has no text of its own yet.
    if (s.company_description && !p.company_description) await db(`programs?id=eq.${p.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ company_description: s.company_description }) });
    if (p.enrich_proposal?.submission_read) continue;
    if (done >= limit || Date.now() - t0 > maxMs) { left++; continue; }
    const base = { id: p.id, company: p.company, program_url: p.program_url || s.program_url || "", extra };
    if (!base.program_url) continue;
    try {
      await readTermsFor({ ...base, enrich_proposal: p.enrich_proposal });
      await readDeepFor({ ...base, tiers: p.tiers });
      const cur = await db(`programs?id=eq.${p.id}&select=enrich_proposal&limit=1`);
      const ep = (cur.ok ? (await cur.json())[0]?.enrich_proposal : null) ?? {};
      await db(`programs?id=eq.${p.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ enrich_proposal: { ...ep, submission_read: true } }) });
      done++;
    } catch { left++; }
  }
  return { done, left };
}
