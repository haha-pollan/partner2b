import Link from "next/link";
import { adminConfigured, db, requireStaff } from "@/lib/admin/session";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;
type Ev = { strategy_id: string | null; event: string; detail: string | null; created_at: string };
type Req = { strategy_id: string | null; created_at: string; when_needed: string | null; would_pay: string | null; partner_type: string | null };
type St = { id: string; company_name: string | null; category: string | null; created_at: string };

async function rows<T>(path: string): Promise<T[] | null> {
  try { const r = await db(path); return r.ok ? ((await r.json()) as T[]) : null; } catch { return null; }
}
const tally = (list: (string | null)[]) => {
  const m = new Map<string, number>();
  for (const v of list) { const k = (v || "").trim(); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

export default async function DiscoveryAnalytics() {
  await requireStaff();
  if (!adminConfigured()) return <div className="adm-card cut"><h1>Setup needed</h1></div>;
  const [evs, reqs, sts, bl] = await Promise.all([
    rows<Ev>("discovery_events?select=strategy_id,event,detail,created_at&order=created_at.desc&limit=20000"),
    rows<Req>("discovery_requests?select=strategy_id,created_at,when_needed,would_pay,partner_type&order=created_at.desc&limit=2000"),
    rows<St>("builder_strategies?select=id,company_name,category,created_at&order=created_at.desc&limit=5000"),
    rows<{ k: string | null }>("builder_leads?select=k:inputs->>pdf_key&limit=5000"),
  ]);
  if (!evs || !reqs || !sts) return <><h1>Discovery analytics</h1><div className="adm-card cut"><p>The discovery tables could not be read. Run supabase/discovery_requests_v2.sql in the Supabase SQL editor.</p></div></>;

  const now = Date.now();
  // A strategy that has a Program builder lead came from the builder. The rest were started by picking partner types directly.
  const fromBuilder = new Set((bl ?? []).map((x) => x.k).filter(Boolean));
  const builderN = sts.filter((x) => fromBuilder.has(x.id)).length, quickN = sts.length - builderN;
  const uniq = (ev: string) => new Set(evs.filter((e) => e.event === ev && e.strategy_id).map((e) => e.strategy_id)).size;
  const views = uniq("page_view"), more = uniq("see_more"), started = uniq("form_start");
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "-");

  const steps = [
    { label: "Strategies built", n: sts.length },
    { label: "Opened the Find my partners page", n: views },
    { label: "Clicked See more", n: more },
    { label: "Started the request form", n: started },
    { label: "Asked for the full list", n: reqs.length },
  ];
  const max = Math.max(1, ...steps.map((s) => s.n));

  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * DAY).toISOString().slice(0, 10);
    return { d, built: sts.filter((s) => s.created_at.slice(0, 10) === d).length, seen: new Set(evs.filter((e) => e.event === "page_view" && e.created_at.slice(0, 10) === d).map((e) => e.strategy_id)).size };
  });
  const dmax = Math.max(1, ...days.map((x) => Math.max(x.built, x.seen)));

  const per = new Map<string, { views: number; more: number; form: number }>();
  for (const e of evs) {
    if (!e.strategy_id) continue;
    const p = per.get(e.strategy_id) ?? { views: 0, more: 0, form: 0 };
    if (e.event === "page_view") p.views++; else if (e.event === "see_more") p.more++; else if (e.event === "form_start") p.form++;
    per.set(e.strategy_id, p);
  }
  const requested = new Set(reqs.map((r) => r.strategy_id));
  const moreTypes = tally(evs.filter((e) => e.event === "see_more").map((e) => e.detail));
  const clickTypes = tally(evs.filter((e) => e.event === "card_click").map((e) => e.detail));
  const tracking = evs.length > 0;

  return (
    <>
      <h1>Discovery analytics</h1>
      <p className="adm-sub">How visitors use Find my partners, from the strategy they built to the request for the full list. Page views and clicks are counted from 20 December 2026. Staff only.</p>

      <div className="adm-card cut" style={{ marginBottom: 16 }}>
        <div className="adm-card-head"><h2>Where strategies come from</h2></div>
        <div className="adm-tu">
          <div className="adm-tu-row"><span className="adm-tu-name">Built a program in the Program builder first</span><span className="adm-tu-bar"><i style={{ width: `${builderN ? Math.max(4, (builderN / Math.max(1, sts.length)) * 100) : 0}%` }} /></span><span className="adm-tu-v">{builderN}</span></div>
          <div className="adm-tu-row"><span className="adm-tu-name">Picked partner types directly, no builder</span><span className="adm-tu-bar"><i style={{ width: `${quickN ? Math.max(4, (quickN / Math.max(1, sts.length)) * 100) : 0}%` }} /></span><span className="adm-tu-v">{quickN}</span></div>
        </div>
      </div>

      <div className="adm-card cut" style={{ marginBottom: 16 }}>
        <div className="adm-card-head"><h2>Funnel</h2><Link href="/admin/discovery">Test a strategy</Link></div>
        <div className="adm-tu">
          {steps.map((s, i) => (
            <div key={s.label} className="adm-tu-row">
              <span className="adm-tu-name">{s.label}</span>
              <span className="adm-tu-bar"><i style={{ width: `${s.n ? Math.max(4, (s.n / max) * 100) : 0}%` }} /></span>
              <span className="adm-tu-v">{s.n}{i > 0 ? <span className="adm-sub"> ({pct(s.n, steps[i - 1].n)} of the step before)</span> : null}</span>
            </div>
          ))}
        </div>
        {!tracking ? <p className="adm-seg-note">No page views or clicks yet. They are counted from 20 December 2026.</p> : null}
      </div>

      <div className="adm-card dark cut" style={{ marginBottom: 16 }}>
        <div className="adm-card-head"><h2>Last 30 days</h2></div>
        <div className="adm-stat">{days.reduce((a, x) => a + x.seen, 0)}</div>
        <p className="adm-sub">strategies opened on the Find my partners page. Lime bars: opened. Grey bars: strategies built.</p>
        <div className="adm-bars" role="img" aria-label="Strategies opened per day over the last 30 days">
          {days.map((x) => (<i key={x.d} title={`${x.d}: ${x.seen} opened, ${x.built} built`} style={{ height: `${Math.max(x.seen ? 8 : 2, (x.seen / dmax) * 100)}%` }} className={x.seen ? "on" : ""} />))}
        </div>
        <div className="adm-bars-axis"><span>{days[0].d.slice(5)}</span><span>today</span></div>
        <div className="adm-bars" style={{ height: 50 }} aria-hidden="true">
          {days.map((x) => (<i key={x.d} style={{ height: `${Math.max(x.built ? 10 : 2, (x.built / dmax) * 100)}%` }} />))}
        </div>
      </div>

      <div className="adm-cols">
        <section className="adm-card cut">
          <div className="adm-card-head"><h2>Partner types people open</h2></div>
          {moreTypes.length ? (
            <table className="adm-table"><thead><tr><th>Partner type</th><th>See more clicks</th></tr></thead><tbody>{moreTypes.map(([t, n]) => (<tr key={t}><td>{t}</td><td>{n}</td></tr>))}</tbody></table>
          ) : <div className="adm-empty">No clicks yet.</div>}
          {clickTypes.length ? <p className="adm-seg-note">Company card clicks: {clickTypes.map(([t, n]) => `${t} ${n}`).join(", ")}</p> : null}
        </section>
        <section className="adm-card cut">
          <div className="adm-card-head"><h2>Requests for the full list</h2><Link href="/admin/requests">All requests</Link></div>
          {reqs.length ? (
            <table className="adm-table"><thead><tr><th>Date</th><th>Partner type</th><th>Needed</th><th>Would pay</th></tr></thead>
              <tbody>{reqs.slice(0, 15).map((r, i) => (<tr key={i}><td>{r.created_at.slice(0, 10)}</td><td>{r.partner_type || "-"}</td><td>{r.when_needed || "-"}</td><td>{r.would_pay || "-"}</td></tr>))}</tbody></table>
          ) : <div className="adm-empty">No requests yet.</div>}
        </section>
      </div>

      <section className="adm-card cut" style={{ marginTop: 16 }}>
        <div className="adm-card-head"><h2>By strategy</h2></div>
        <div style={{ overflowX: "auto" }}>
          <table className="adm-table">
            <thead><tr><th>Company</th><th>Source</th><th>Built</th><th>Page views</th><th>See more</th><th>Form started</th><th>Requested</th></tr></thead>
            <tbody>
              {sts.slice(0, 50).map((s) => {
                const p = per.get(s.id);
                return (<tr key={s.id}><td><Link href={`/admin/discovery?id=${s.id}`}>{s.company_name || "Unnamed"}</Link></td><td>{fromBuilder.has(s.id) ? "Program builder" : "Picked types"}</td><td>{s.created_at.slice(0, 10)}</td><td>{p?.views ?? 0}</td><td>{p?.more ?? 0}</td><td>{p?.form ?? 0}</td><td>{requested.has(s.id) ? "Yes" : "No"}</td></tr>);
              })}
            </tbody>
          </table>
        </div>
        {sts.length > 50 ? <p className="adm-more">Showing the latest 50 of {sts.length}.</p> : null}
      </section>
    </>
  );
}
