import Link from "next/link";
import { adminConfigured, db, requireStaff } from "@/lib/admin/session";
import { Toby } from "@/components/Toby";
import { TOOLS as TOOL_DEFS } from "@/lib/admin/tools";
import { fetchAll } from "@/lib/enrich/run";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;
const KIND: Record<string, string> = { submit: "Add program", claim: "Claim", report: "Report" };
const TOOLS: [string, string][] = [
  ["assessment_leads", "Assessment"],
  ["calculator_leads", "Calculators"],
  ["builder_leads", "Program builder"],
  ["playbook_downloads", "Playbook"],
  ["newsletter_subscribers", "Newsletter"],
];

type Sub = { id: number; created_at: string; kind: string; status: string | null; company: string | null; listing: string | null; name: string | null; channel?: string | null };
type Lead = { created_at: string; email: string };
type Prog = { id: number; slug: string; company: string; product_category: string | null; description: string | null; company_description: string | null; commission_models: string[] | null; published: boolean };
type DEvent = { strategy_id: string | null; event: string; created_at: string };
type DReq = { created_at: string; would_pay: string | null; when_needed: string | null };
type DStrat = { id: string; created_at: string };
type Log = { at: string; staff_email: string; action: string; target: string | null };

async function rows<T>(path: string): Promise<T[] | null> {
  try {
    const r = await db(path);
    return r.ok ? ((await r.json()) as T[]) : null;
  } catch { return null; }
}

async function count(table: string, filter?: string): Promise<number | null> {
  try {
    const r = await db(`${table}?select=id&limit=1${filter ? `&${filter}` : ""}`, { headers: { Prefer: "count=exact" } });
    if (!r.ok) return null;
    const n = Number((r.headers.get("content-range") || "").split("/")[1]);
    return Number.isFinite(n) ? n : null;
  } catch { return null; }
}

function ago(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  return d <= 0 ? "today" : d === 1 ? "1 day" : `${d} days`;
}

export default async function Dashboard() {
  const staff = await requireStaff();
  if (!adminConfigured()) return <div className="adm-card cut"><h1>Setup needed</h1><p className="adm-sub">SUPABASE_SERVICE_ROLE_KEY is not set.</p></div>;
  const isSuper = staff.role === "super_admin";

  const [toolCounts, subs, progs, log, dEvents, dReqs, dStrats, ...leadSets] = await Promise.all([
    Promise.all(TOOL_DEFS.map((t) => count(t.table, t.filter))),
    rows<Sub>("submissions?select=id,created_at,kind,status,company,listing,name,channel&order=created_at.asc&limit=5000"),
    fetchAll<Prog>("programs?select=id,slug,company,product_category,description,company_description,commission_models,published&order=id.asc").catch(() => null),
    rows<Log>(`admin_log?select=at,staff_email,action,target&order=at.desc&limit=8${isSuper ? "" : `&staff_email=eq.${encodeURIComponent(staff.email)}`}`),
    rows<DEvent>("discovery_events?select=strategy_id,event,created_at&order=created_at.desc&limit=20000"),
    rows<DReq>("discovery_requests?select=created_at,would_pay,when_needed&order=created_at.desc&limit=2000"),
    rows<DStrat>("builder_strategies?select=id,created_at&order=created_at.desc&limit=5000"),
    ...TOOLS.map(([t]) => rows<Lead>(`${t}?select=created_at,email&order=created_at.desc&limit=1000`)),
  ]);

  const now = Date.now();
  const waiting = (subs ?? []).filter((s) => !s.status || s.status === "new");
  const published = (progs ?? []).filter((p) => p.published);
  const drafts = (progs ?? []).length - published.length;

  const segCount = new Map<string, number>();
  for (const p of published) { const k = (p.product_category || "").trim(); if (k) segCount.set(k, (segCount.get(k) ?? 0) + 1); }
  const segments = [...segCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 7);
  const segMax = Math.max(1, ...segments.map((x) => x[1]));


  // Leads: every tool except the newsletter counts as a lead; subscribers are shown separately
  const leadTools = TOOLS.map(([t, label], i) => ({ t, label, data: leadSets[i] }));
  const leadSources = leadTools.filter((x) => x.t !== "newsletter_subscribers");
  const subscribers = leadTools.find((x) => x.t === "newsletter_subscribers")?.data ?? null;
  const allLeads = leadSources.flatMap((x) => (x.data ?? []).map((l) => ({ ...l, label: x.label })));
  const leads7 = allLeads.filter((l) => now - new Date(l.created_at).getTime() < 7 * DAY).length;
  const latest = [...allLeads].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
  const leadsBlocked = leadSources.some((x) => x.data === null);

  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * DAY).toISOString().slice(0, 10);
    return { d, n: allLeads.filter((l) => l.created_at.slice(0, 10) === d).length };
  });
  const max = Math.max(1, ...days.map((x) => x.n));
  const total30 = days.reduce((a, x) => a + x.n, 0);

  // Partner discovery: the funnel from a saved strategy to a request for the full list
  const dOk = dEvents !== null && dReqs !== null && dStrats !== null;
  const since7 = now - 7 * DAY;
  const evAll = dEvents ?? [], reqAll = dReqs ?? [], stAll = dStrats ?? [];
  const uniq = (list: DEvent[], ev: string) => new Set(list.filter((e) => e.event === ev && e.strategy_id).map((e) => e.strategy_id)).size;
  const in7 = (iso: string) => new Date(iso).getTime() >= since7;
  const funnel = (ev: DEvent[], rq: DReq[], st: DStrat[]) => [
    { label: "Strategies built", n: st.length },
    { label: "Opened the Find my partners page", n: uniq(ev, "page_view") },
    { label: "Clicked See more", n: uniq(ev, "see_more") },
    { label: "Started the request form", n: uniq(ev, "form_start") },
    { label: "Asked for the full list", n: rq.length },
  ];
  const dAll = funnel(evAll, reqAll, stAll);
  const d7 = funnel(evAll.filter((e) => in7(e.created_at)), reqAll.filter((r) => in7(r.created_at)), stAll.filter((x) => in7(x.created_at)));
  const dMax = Math.max(1, ...dAll.map((x) => x.n));
  const dTracking = evAll.length > 0;

  const toolUse = TOOL_DEFS.map((t, i) => ({ ...t, n: toolCounts[i] }));
  const toolTotal = toolUse.some((t) => t.n === null) ? null : toolUse.reduce((a, t) => a + (t.n ?? 0), 0);
  const toolMax = Math.max(1, ...toolUse.map((t) => t.n ?? 0));

  const hour = Number(new Date().toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/Warsaw" })) % 24;
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = staff.name.split(" ")[0];
  const na = (v: number | null | undefined) => (v === null || v === undefined ? "-" : v);
  const oldest = waiting[0];
  const say = !subs
    ? "I could not load the inbox. Check the connection and reload."
    : waiting.length > 0
    ? `${waiting.length === 1 ? "One new submission is" : `${waiting.length} new submissions are`} waiting. Start with ${oldest.company || oldest.listing || "the oldest one"}.`
    : drafts > 0
    ? `The inbox is clear. ${drafts} ${drafts === 1 ? "draft waits" : "drafts wait"} to be published.`
    : "The inbox is clear and the directory looks tidy.";

  // Programs submitted through the public "Add a program" form: total and last 30 days vs the 30 days before
  const sent = (subs ?? []).filter((s) => s.kind === "submit");
  const sent30 = sent.filter((s) => now - new Date(s.created_at).getTime() < 30 * DAY).length;
  const sentPrev30 = sent.filter((s) => { const a = now - new Date(s.created_at).getTime(); return a >= 30 * DAY && a < 60 * DAY; }).length;
  const chCount = new Map<string, number>();
  for (const s of sent) { if (s.channel) chCount.set(s.channel, (chCount.get(s.channel) ?? 0) + 1); }
  const channels = [...chCount.entries()].sort((a, b) => b[1] - a[1]);
  const chMax = Math.max(1, ...channels.map((x) => x[1]));
  const untracked = sent.filter((s) => !s.channel).length;
  const diff = sent30 - sentPrev30;
  const sentSub = !subs ? undefined : `${sent30} in the last 30 days, ${sentPrev30} in the 30 days before (${diff > 0 ? "+" : diff < 0 ? "-" : ""}${Math.abs(diff)})`;
  const discoveryUsers = dOk ? dAll[1].n : null;

  const kpis: { label: string; n: number | string; sub?: string; href?: string; tone: number; rot: number }[] = [
    { label: "New submissions", n: na(subs ? waiting.length : null), href: "/admin/submissions", tone: 1, rot: -1.2 },
    { label: "Programs live", n: na(progs ? published.length : null), href: "/admin/programs?show=published", tone: 0, rot: 0.9 },
    { label: "Programs submitted", n: na(subs ? sent.length : null), sub: sentSub, href: "/admin/submissions", tone: 2, rot: -0.7 },
    { label: "Subscribers", n: na(subscribers ? subscribers.length : null), href: "/admin/subscribers", tone: 0, rot: 1.1 },
    { label: "Used partner discovery", n: na(discoveryUsers), sub: dOk ? `opened Find my partners, from ${dAll[0].n} strategies built` : undefined, href: "/admin/discovery-analytics", tone: 1, rot: -0.9 },
  ];

  return (
    <>
      <div className="adm-hero">
        <div>
          <h1>{greet}, <span className="hl">{first}</span></h1>
          <p className="adm-tapes ptapes" aria-label="Today in numbers">
            <span className="pt pt1">{na(subs ? waiting.length : null)} to review</span>
            <span className="pt pt2">{na(leadsBlocked ? null : leads7)} new leads this week</span>
          </p>
        </div>
        <div className="adm-toby" aria-hidden="false">
          <div className="adm-bubble">{say}</div>
          <div className="adm-slot cut" aria-hidden="true"><Toby height={150} rows={26} glasses animate={false} /></div>
        </div>
      </div>

      <div className="adm-kpis">
        {kpis.map((k) => {
          const inner = (
            <>
              <span className="adm-kpi-l">{k.label}</span>
              <span className="adm-kpi-n">{k.n}</span>
              {k.sub && <span className="adm-kpi-s">{k.sub}</span>}
              {k.href && <span className="adm-kpi-go" aria-hidden="true">→</span>}
            </>
          );
          const st = { transform: `rotate(${k.rot}deg)` };
          return k.href ? (
            <Link key={k.label} href={k.href} className={`adm-kpi cut t${k.tone}`} style={st}>{inner}</Link>
          ) : (
            <div key={k.label} className={`adm-kpi cut t${k.tone}`} style={st}>{inner}</div>
          );
        })}
      </div>

      {leadsBlocked && <p className="adm-note cut">Some lead tables cannot be read yet. Run the grants block at the end of supabase/admin.sql in the Supabase SQL editor.</p>}

      <div className="adm-cols">
        <section className="adm-card cut">
          <div className="adm-card-head"><h2>Needs attention</h2><Link href="/admin/submissions">View all</Link></div>
          {!subs ? <div className="adm-empty">Could not load submissions.</div> : waiting.length === 0 ? <div className="adm-empty">No new submissions. All caught up.</div> : (
            <div className="adm-rows">
              {waiting.slice(0, 6).map((s) => (
                <Link key={s.id} href={`/admin/submissions/${s.id}`} className="adm-row cut">
                  <span className="adm-row-t"><b>{s.company || s.listing || "Open"}</b><span>{KIND[s.kind] ?? s.kind}{s.name ? `, ${s.name}` : ""}</span></span>
                  <span className="adm-row-w">{ago(s.created_at)}</span>
                  <span className="adm-row-go" aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          )}
          {waiting.length > 6 && <p className="adm-more">and {waiting.length - 6} more, oldest first</p>}
        </section>

        <section className="adm-card dark cut">
          <div className="adm-card-head"><h2>Leads, 30 days</h2></div>
          <div className="adm-stat">{leadsBlocked ? "-" : total30}</div>
          <div className="adm-bars" role="img" aria-label="Leads per day over the last 30 days">
            {days.map((x) => (<i key={x.d} title={`${x.d}: ${x.n}`} style={{ height: `${Math.max(x.n ? 8 : 2, (x.n / max) * 100)}%` }} className={x.n ? "on" : ""} />))}
          </div>
          <div className="adm-bars-axis"><span>{days[0].d.slice(5)}</span><span>today</span></div>
        </section>
      </div>

      <div className="adm-cols">
        <section className="adm-card cut">
          <div className="adm-card-head"><h2>Tool use</h2><Link href="/admin/tools">All tools</Link></div>
          <div className="adm-tu-total"><span className="adm-tu-n cut">{toolTotal ?? "-"}</span><span className="adm-tu-l">uses in total, all tools</span></div>
          <div className="adm-tu">
            {toolUse.map((t) => (
              <Link key={t.slug} href={`/admin/tools/${t.slug}`} className="adm-tu-row">
                <span className="adm-tu-name">{t.label}</span>
                <span className="adm-tu-bar"><i style={{ width: `${t.n ? Math.max(4, (t.n / toolMax) * 100) : 0}%` }} /></span>
                <span className="adm-tu-v">{t.n ?? "-"}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="adm-card lime cut">
          <div className="adm-card-head"><h2>Top 7 segments</h2><Link href="/admin/programs?show=published">Programs</Link></div>
          {!progs ? <div className="adm-empty">Could not load programs.</div> : segments.length === 0 ? <div className="adm-empty">No categories yet.</div> : (
            <div className="adm-seg">
              {segments.map(([name, n]) => (
                <div key={name} className="adm-seg-row">
                  <span className="adm-seg-name" title={name}>{name}</span>
                  <span className="adm-seg-bar"><i style={{ width: `${Math.max(4, (n / segMax) * 100)}%` }} /></span>
                  <span className="adm-seg-v">{n}</span>
                </div>
              ))}
            </div>
          )}
          <p className="adm-seg-note">Published programs by product category</p>
        </section>
      </div>

      <section className="adm-card cut">
        <div className="adm-card-head"><h2>Partner discovery</h2><Link href="/admin/discovery-analytics">Full analytics</Link></div>
        {!dOk ? <div className="adm-empty">Discovery tables could not be read.</div> : (
          <>
            <div className="adm-df">
              <div className="adm-df-row adm-df-h"><span /><span /><span>All time</span><span>This week</span></div>
              {dAll.map((x, i) => (
                <div key={x.label} className="adm-df-row">
                  <span className="adm-df-name">{x.label}</span>
                  <span className="adm-df-bar"><i style={{ width: `${x.n ? Math.max(3, (x.n / dMax) * 100) : 0}%` }} /></span>
                  <span className="adm-df-n">{x.n}</span>
                  <span className={`adm-df-w${d7[i].n ? " on" : ""}`}>{d7[i].n ? `+${d7[i].n}` : "0"}</span>
                </div>
              ))}
            </div>
            <p className="adm-seg-note">{dTracking ? "Counted by strategy, all time. Page views and clicks are counted from 20 December 2026." : "Page views and clicks are counted from 20 December 2026. None yet."}</p>
          </>
        )}
      </section>

      <section className="adm-card cut">
        <div className="adm-card-head"><h2>Where programs come from</h2><Link href="/admin/submissions?tab=all">Submissions</Link></div>
        {channels.length === 0 ? <div className="adm-empty">Nothing tracked yet. New submissions will show their channel here.</div> : (
          <div className="adm-tu">
            {channels.map(([name, n]) => (
              <div key={name} className="adm-tu-row">
                <span className="adm-tu-name">{name}</span>
                <span className="adm-tu-bar"><i style={{ width: `${Math.max(4, (n / chMax) * 100)}%` }} /></span>
                <span className="adm-tu-v">{n}</span>
              </div>
            ))}
          </div>
        )}
        <p className="adm-seg-note">Add a program submissions with a tracked channel. {untracked} earlier ones were sent before tracking started.</p>
      </section>

      <section className="adm-card cut">
          <div className="adm-card-head"><h2>Latest tool users</h2><Link href="/admin/tools">All tools</Link></div>
        {latest.length === 0 ? <div className="adm-empty">{leadsBlocked ? "Lead tables are not readable yet." : "No leads yet."}</div> : (
          <table className="adm-table">
            <thead><tr><th>When</th><th>Source</th><th>Email</th></tr></thead>
            <tbody>{latest.map((l, i) => (<tr key={i}><td>{ago(l.created_at)}</td><td>{l.label}</td><td>{l.email}</td></tr>))}</tbody>
          </table>
        )}
      </section>

      <section className="adm-card dark cut">
        <div className="adm-card-head"><h2>{isSuper ? "Recent activity" : "Your activity"}</h2></div>
        {!log ? <div className="adm-empty">Activity could not be loaded.</div> : log.length === 0 ? <div className="adm-empty">Nothing yet.</div> : (
          <ul className="adm-log">
            {log.map((l, i) => (<li key={i}><span className="w">{ago(l.at)}</span><span>{l.staff_email}</span><span>{l.action}</span><span>{l.target || "-"}</span></li>))}
          </ul>
        )}
      </section>
    </>
  );
}
