import Link from "next/link";
import { db, requireStaff } from "@/lib/admin/session";

export const dynamic = "force-dynamic";
type R = { id: number; company: string; program_url: string; product_category: string | null; enrich_proposal: { classify?: { verdict: string; reason?: string; better_url?: string } } | null };
const ORDER = ["program", "hub_only", "integrations", "not_program", "unreadable"];
const LABEL: Record<string, string> = { program: "Real program, wrongly rejected", hub_only: "Partner list only, no way to join", integrations: "Integrations or app list", not_program: "Not a program", unreadable: "Could not be read" };

export default async function Links() {
  await requireStaff();
  const r = await db("programs?select=id,company,program_url,product_category,enrich_proposal&published=eq.true&no_public_program=not.is.true&terms_status=eq.not_program&enrich_proposal->classify=not.is.null&order=company.asc&limit=1000");
  const rows: R[] = r.ok ? await r.json() : [];
  const by: Record<string, R[]> = {};
  for (const x of rows) (by[x.enrich_proposal?.classify?.verdict ?? "unreadable"] ??= []).push(x);
  return (
    <div className="adm-card cut">
      <h1>Doubtful links, sorted</h1>
      <p className="adm-sub"><Link href="/admin/enrichment" style={{ textDecoration: "underline" }}>Back to enrichment</Link>. {rows.length} sorted so far. Nothing here has been changed on the site.</p>
      {ORDER.filter((k) => by[k]?.length).map((k) => (
        <section key={k} style={{ marginTop: 28 }}>
          <h2>{LABEL[k]} ({by[k].length})</h2>
          <table className="adm-table"><thead><tr><th>Company</th><th>Link</th><th>Reason</th><th>Better link</th></tr></thead><tbody>
            {by[k].map((x) => (
              <tr key={x.id}>
                <td>{x.company}</td>
                <td><a href={x.program_url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>{x.program_url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60)}</a></td>
                <td>{x.enrich_proposal?.classify?.reason}</td>
                <td>{x.enrich_proposal?.classify?.better_url ? <a href={x.enrich_proposal.classify.better_url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>open</a> : ""}</td>
              </tr>
            ))}
          </tbody></table>
        </section>
      ))}
    </div>
  );
}
