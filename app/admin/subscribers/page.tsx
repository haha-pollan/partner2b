import Link from "next/link";
import { adminConfigured, db, requireStaff } from "@/lib/admin/session";
import { hostOf } from "@/lib/admin/tools";

export const dynamic = "force-dynamic";
const PAGE = 50;
type Row = { id?: number; created_at: string; email: string; source?: string | null; referrer?: string | null };

export default async function Subscribers({ searchParams }: { searchParams: Promise<{ q?: string; p?: string }> }) {
  await requireStaff();
  if (!adminConfigured()) return <div className="adm-card cut"><h1>Setup needed</h1></div>;
  const { q = "", p = "1" } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  const term = q.trim().replace(/[%*,()]/g, "");
  const filter = term ? `&email=ilike.*${encodeURIComponent(term)}*` : "";
  const r = await db(`newsletter_subscribers?select=*&order=created_at.desc&limit=${PAGE}&offset=${(page - 1) * PAGE}${filter}`, { headers: { Prefer: "count=exact" } });
  const rows: Row[] = r.ok ? await r.json() : [];
  const total = Number((r.headers.get("content-range") || "").split("/")[1]) || rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (np: number) => `/admin/subscribers?q=${encodeURIComponent(term)}&p=${np}`;

  return (
    <div className="adm-card cut">
      <h1>Subscribers</h1>
      <p className="adm-sub">{r.ok ? `${total} ${total === 1 ? "person" : "people"} signed up for the newsletter on the website.` : "This table cannot be read yet. Run the grants block at the end of supabase/admin.sql."}</p>
      <form className="adm-tabs" style={{ alignItems: "center" }}>
        <input name="q" defaultValue={term} placeholder="Search by email" className="field" style={{ maxWidth: 280 }} />
        <button className="btn btn-s btn-sm" type="submit">Search</button>
      </form>
      {rows.length === 0 ? <div className="adm-empty">{r.ok ? "Nobody yet." : "No access."}</div> : (
        <table className="adm-table">
          <thead><tr><th>Date</th><th>Email</th><th>Signed up on</th><th>Came from</th></tr></thead>
          <tbody>{rows.map((x, i) => (
            <tr key={x.id ?? i}>
              <td>{x.created_at.slice(0, 10)}</td>
              <td>{x.email}</td>
              <td>{x.source || "-"}</td>
              <td>{hostOf(x.referrer ?? "") || "-"}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
      {pages > 1 && (
        <div className="adm-tabs" style={{ marginTop: 18 }}>
          {page > 1 && <Link className="adm-tab" href={qs(page - 1)}>Previous</Link>}
          <span className="adm-tab on">Page {page} of {pages}</span>
          {page < pages && <Link className="adm-tab" href={qs(page + 1)}>Next</Link>}
        </div>
      )}
    </div>
  );
}
