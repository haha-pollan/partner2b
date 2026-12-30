import Link from "next/link";
import { adminConfigured, db, requireStaff } from "@/lib/admin/session";
import { getState, processedToday } from "@/lib/enrich/run";
import { countMissing } from "@/lib/enrich/details";
import { termsProgress } from "@/lib/enrich/terms";
import { deepProgress } from "@/lib/enrich/deep";
import { classifyProgress } from "@/lib/enrich/classify";
import { ALL_CATEGORIES, PARTNER_TYPES } from "@/lib/enrich/vocab";
import { hostOf } from "@/lib/enrich/fetch";
import { removeSite, addProgramPagesAsSources, addSource, approveConfident, findNow, importDirectory, reviewMany, reviewOne, runNow, runTerms, runDeep, runClassify, runSubmitted, runNoPublic, runSettle, showTerms, setCap, toggleSource, togglePause } from "./actions";
import SelectAll from "./SelectAll";
import Submit from "./Submit";
import ActButton from "./ActButton";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
const PAGE = 50;

type Co = { id: number; domain: string; name: string; website: string; description: string | null; country: string | null; company_kind: string; partner_types: string[]; subtype: string | null; categories: string[]; serves_sizes: string[]; engages_at: string[]; has_program: boolean | null; program_url: string | null; confidence: number | null; status: string; source_url: string | null };
type Src = { id: number; url: string; label: string | null; partner_type_hint: string | null; category_hint: string | null; active: boolean; found_count: number; last_run_at: string | null; last_status: string | null; added_by: string };

async function count(path: string) {
  const r = await db(`${path}${path.includes("?") ? "&" : "?"}select=id&limit=1`, { headers: { Prefer: "count=exact" } });
  return r.ok ? Number((r.headers.get("content-range") || "").split("/")[1]) || 0 : 0;
}
const pillClass = (s: string) => (s === "approved" ? "added" : s === "pending" ? "in_review" : "rejected");
const when = (iso: string | null) => (iso ? iso.slice(0, 16).replace("T", " ") : "never");

function SettleCard({ isSuper }: { isSuper: boolean }) {
  return (
    <div className="adm-box" style={{ margin: "0 0 22px" }}>
      <h2>Settle sorted listings</h2>
      <p className="adm-sub">Acts on the sorted verdicts: a better link on the same site is swapped in and read again, listings that are not real program pages are unpublished, and unreadable pages get one more read before they are unpublished. Rows are kept. This also runs by itself every night.</p>
      {isSuper ? (
        <form action={runSettle}><Submit label="Settle now" busy="Working" cls="btn-p" /></form>
      ) : null}
    </div>
  );
}

function NoPublicCard({ isSuper }: { isSuper: boolean }) {
  return (
    <div className="adm-box" style={{ margin: "0 0 22px" }}>
      <h2>Listings flagged &quot;no public program&quot;</h2>
      <p className="adm-sub">Live listings that every read step skips. Each link is opened: real program pages are read in full, the rest are unpublished. This also runs by itself every night.</p>
      {isSuper ? (
        <form action={runNoPublic}><Submit label="Check these listings" busy="Checking, about four minutes" cls="btn-p" /></form>
      ) : null}
    </div>
  );
}

function SubmittedCard({ isSuper }: { isSuper: boolean }) {
  return (
    <div className="adm-box" style={{ margin: "0 0 22px" }}>
      <h2>Submitted programs</h2>
      <p className="adm-sub">Programs that came in through the public form are read again with the company&apos;s own submission text and its website together, so tiers, discounts and benefits they told us about reach the page. This also runs by itself every night.</p>
      {isSuper ? (
        <form action={runSubmitted}><Submit label="Update submitted programs" busy="Reading, about four minutes" cls="btn-p" /></form>
      ) : null}
    </div>
  );
}

async function DeepCard({ isSuper }: { isSuper: boolean }) {
  const d = await deepProgress();
  return (
    <div className="adm-box" style={{ margin: "0 0 22px" }}>
      <h2>Deep read</h2>
      <p className="adm-sub">A second reading of each program&apos;s pages: tracking window, payout minimum and timing, tier requirements, joining steps and named partners. Only values backed by a quote on the page are kept.</p>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", margin: "8px 0 14px" }}>
        {[["Programs to read", d.total], ["Left to read", d.todo], ["With new facts", d.ok], ...d.left.filter((x) => x.group !== "ok").map((x) => [`Left: ${x.label}`, x.left])].map(([l, n]) => (
          <div key={String(l)}><div className="adm-stat">{n}</div><div className="adm-sub">{l}</div></div>
        ))}
      </div>
      {isSuper ? (
        <form action={runDeep} style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <select name="group" aria-label="Which programs">{d.left.map((x) => <option key={x.group} value={x.group}>{x.label} ({x.left} left)</option>)}</select>
          <input name="limit" type="number" min={1} max={2000} defaultValue={50} style={{ width: 90 }} aria-label="How many programs" />
          <Submit label="Read the next programs" busy="Reading, about four minutes" cls="btn-p" />
        </form>
      ) : null}
    </div>
  );
}

async function ClassifyCard({ isSuper }: { isSuper: boolean }) {
  const c = await classifyProgress();
  return (
    <div className="adm-box" style={{ margin: "0 0 22px" }}>
      <h2>Sort doubtful links</h2>
      <p className="adm-sub">Listings whose link was judged &quot;not a program page&quot;, and live listings with no tiers, benefits, steps or commission. Opens each link and decides: real program, partner list only, integrations list, or not a program. Saves a verdict and a reason only, nothing is unpublished. <Link href="/admin/enrichment/links" style={{ textDecoration: "underline" }}>See the results</Link></p>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", margin: "8px 0 14px" }}>
        {[["Doubtful and thin listings", c.total], ["Sorted", c.done], ["Left", c.todo], ["Thin ones left", c.thinLeft]].map(([l, n]) => (
          <div key={String(l)}><div className="adm-stat">{n}</div><div className="adm-sub">{l}</div></div>
        ))}
      </div>
      {isSuper ? (
        <form action={runClassify} style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <select name="group" aria-label="Which links"><option value="thin">Thin listings</option><option value="doubtful">Doubtful links</option></select>
          <input name="limit" type="number" min={1} max={800} defaultValue={100} style={{ width: 90 }} aria-label="How many links" />
          <Submit label="Sort the next links" busy="Reading, about four minutes" cls="btn-p" />
        </form>
      ) : null}
    </div>
  );
}

async function TermsCard({ isSuper }: { isSuper: boolean }) {
  const t = await termsProgress();
  const read = t.total - t.todo;
  return (
    <div className="adm-box" style={{ margin: "0 0 22px" }}>
      <h2>Program terms</h2>
      <p className="adm-sub">Reads each program&apos;s official page for commission, recurring, regions, who can join, deal registration, MDF and more. A value is kept only when it is backed by a quote found on the page.</p>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", margin: "8px 0 14px" }}>
        {[["Programs to read", t.total], ["Read so far", read], ["With terms found", t.ok], ["Broken links", t.dead], ["Shown on listings", t.shown]].map(([l, n]) => (
          <div key={String(l)}><div className="adm-stat">{n}</div><div className="adm-sub">{l}</div></div>
        ))}
      </div>
      {isSuper ? (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <form action={runTerms}><Submit label="Read the next batch" busy="Reading, about four minutes" cls="btn-p" /></form>
          <form action={showTerms}><input type="hidden" name="on" value="true" /><Submit label="Show terms on listings" busy="Saving" cls="btn-s" /></form>
          <form action={showTerms}><input type="hidden" name="on" value="false" /><Submit label="Hide terms from listings" busy="Saving" cls="btn-s" /></form>
        </div>
      ) : null}
    </div>
  );
}

export default async function Enrichment({ searchParams }: { searchParams: Promise<{ tab?: string; p?: string; q?: string; show?: string; msg?: string }> }) {
  const staff = await requireStaff();
  if (!adminConfigured()) return <div className="adm-card cut"><h1>Setup needed</h1></div>;
  const { tab = "review", p = "1", q = "", show = "approved", msg = "" } = await searchParams;
  const isSuper = staff.role === "super_admin";
  const page = Math.max(1, Number(p) || 1);

  const [pending, approved, rejected, queued, sources, today, state, withProg, noProg, unclearProg, mine, live, detailsLeft] = await Promise.all([
    count("companies?status=eq.pending"), count("companies?status=eq.approved"), count("companies?status=eq.rejected"),
    count("enrich_queue?status=eq.queued"), count("enrich_sources?active=eq.true"), processedToday(), getState(), count("companies?status=eq.approved&added_by=eq.enrichment&has_program=eq.true"), count("companies?status=eq.approved&added_by=eq.enrichment&has_program=eq.false"), count("companies?status=eq.approved&added_by=eq.enrichment&has_program=is.null"), count("companies?status=eq.approved&added_by=eq.enrichment"), count("programs?published=eq.true"), countMissing(),
  ]);

  let rows: Co[] = []; let total = 0; let srcs: Src[] = [];
  if (tab === "sources") {
    const r = await db("enrich_sources?select=*&order=id.desc&limit=200");
    srcs = r.ok ? await r.json() : [];
  } else {
    const term = q.trim().replace(/[%*,()]/g, "");
    const status = tab === "review" ? "pending" : ["approved", "pending", "rejected"].includes(show) ? show : "approved";
    const filter = `&status=eq.${status}${term ? `&name=ilike.*${encodeURIComponent(term)}*` : ""}`;
    const order = tab === "review" ? "confidence.desc.nullslast,id.asc" : "name.asc";
    const r = await db(`companies?select=*&order=${order}&limit=${PAGE}&offset=${(page - 1) * PAGE}${filter}`, { headers: { Prefer: "count=exact" } });
    rows = r.ok ? await r.json() : [];
    total = Number((r.headers.get("content-range") || "").split("/")[1]) || rows.length;
  }
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (np: number) => `/admin/enrichment?tab=${tab}&show=${show}&q=${encodeURIComponent(q)}&p=${np}`;
  const tabLink = (t: string, label: string) => <Link href={`/admin/enrichment?tab=${t}`} className={`btn btn-sm ${tab === t ? "btn-p" : "btn-s"}`}>{label}</Link>;

  return (
    <div className="adm-card cut">
      <h1>Company enrichment</h1>
      <p className="adm-sub">Builds the company database for partner discovery. It reads source pages, opens each company website, and files what it finds for your review. Company facts only, no personal data.</p>
      {msg ? <div className="adm-ok">{msg}</div> : null}

      <div className="adm-sub" style={{ marginTop: 18, textTransform: "uppercase", letterSpacing: 1 }}>1. Directory on partner2b.com (partner programs only)</div>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", margin: "8px 0 18px" }}>
        {[["Programs published", live]].map(([l, n]) => (
          <div key={String(l)}><div className="adm-stat">{n}</div><div className="adm-sub">{l}</div></div>
        ))}
      </div>
      <div className="adm-sub" style={{ textTransform: "uppercase", letterSpacing: 1 }}>2. Company database found by enrichment (internal, for discovery)</div>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", margin: "8px 0 18px" }}>
        {[["Approved companies", mine], ["With partner program", withProg], ["Without partner program", noProg], ["Program unclear", unclearProg], ["To review", pending]].map(([l, n]) => (
          <div key={String(l)}><div className="adm-stat">{n}</div><div className="adm-sub">{l}</div></div>
        ))}
      </div>
      <div className="adm-sub" style={{ textTransform: "uppercase", letterSpacing: 1 }}>The job</div>
      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", margin: "8px 0 18px" }}>
        {[["Queued", queued], ["Active sources", sources], ["Checked today", `${today} of ${state.daily_cap}`], ["Details still to fill (region, size, stage)", detailsLeft]].map(([l, n]) => (
          <div key={String(l)}><div className="adm-stat">{n}</div><div className="adm-sub">{l}</div></div>
        ))}
      </div>
      <div className="adm-sub">{approved - mine} directory vendors are also copied into the company database so discovery can suggest them. They are not counted in the numbers above.</div>
      <p className="adm-sub">{state.paused ? "Paused. " : ""}Last run: {when(state.last_run_at)}{state.last_run_note ? `, ${state.last_run_note}` : ""}. The job also runs by itself every hour.</p>

      {isSuper ? (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", margin: "14px 0 22px" }}>
          <form action={runNow}><Submit label="Run a batch now" busy="Running, this takes a few minutes" cls="btn-p" /></form>
          <form action={findNow}><Submit label="Find new sources" busy="Searching, about a minute" cls="btn-s" /></form>
          <form action={addProgramPagesAsSources}><Submit label="Add partner pages of directory companies" busy="Adding" cls="btn-s" /></form>
          <form action={importDirectory}><Submit label="Add directory vendors" busy="Adding, about a minute" cls="btn-s" /></form>
          <form action={setCap} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input name="cap" type="number" defaultValue={state.daily_cap} min={10} max={3000} className="field" style={{ width: 90, padding: "8px 12px", fontSize: 15 }} aria-label="Daily cap" />
            <Submit label="Save daily cap" busy="Saving" cls="btn-s" />
          </form>
          <form action={togglePause}><input type="hidden" name="paused" value={state.paused ? "false" : "true"} /><Submit label={state.paused ? "Resume" : "Pause"} busy="Saving" cls="btn-s" /></form>
        </div>
      ) : null}

      <TermsCard isSuper={isSuper} />
      <SettleCard isSuper={isSuper} />
      <NoPublicCard isSuper={isSuper} />
      <SubmittedCard isSuper={isSuper} />
      <DeepCard isSuper={isSuper} />
      <ClassifyCard isSuper={isSuper} />

      <div className="adm-tabs">{tabLink("review", `Review (${pending})`)}{tabLink("companies", "Companies")}{tabLink("sources", "Sources")}</div>

      {tab === "sources" ? (
        <>
          <form action={addSource} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
            <input name="url" placeholder="Page that lists companies, for example a partner finder" className="field" style={{ minWidth: 320, padding: "8px 14px", fontSize: 15 }} required />
            <input name="label" placeholder="Name (optional)" className="field" style={{ width: 180, padding: "8px 14px", fontSize: 15 }} />
            <select name="type" className="field" style={{ width: 200, padding: "8px 14px", fontSize: 15 }}><option value="">Partner type (optional)</option>{PARTNER_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
            <select name="category" className="field" style={{ width: 220, padding: "8px 14px", fontSize: 15 }}><option value="">Category (optional)</option>{ALL_CATEGORIES.map((t) => <option key={t}>{t}</option>)}</select>
            <button className="btn btn-p btn-sm" type="submit">Add source</button>
          </form>
          {isSuper ? (
            <form action={removeSite} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
              <input name="host" placeholder="Remove all sources from a site, for example biochannelpartners.com" className="field" style={{ minWidth: 320, padding: "8px 14px", fontSize: 15 }} required />
              <button className="btn btn-s btn-sm" type="submit">Remove site</button>
            </form>
          ) : null}
          {srcs.length === 0 ? <div className="adm-empty">No sources yet. Add a page that lists companies, or press Find new sources.</div> : (
            <table className="adm-table">
              <thead><tr><th>Source</th><th>Hints</th><th>Last run</th><th>Found</th><th></th></tr></thead>
              <tbody>{srcs.map((s) => (
                <tr key={s.id}>
                  <td><a href={s.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>{s.label || hostOf(s.url)}</a><br /><span className="adm-sub">{hostOf(s.url)} · added by {s.added_by}</span></td>
                  <td>{[s.partner_type_hint, s.category_hint].filter(Boolean).join(", ") || "none"}</td>
                  <td>{when(s.last_run_at)}<br /><span className="adm-sub">{s.last_status || ""}</span></td>
                  <td>{s.found_count}</td>
                  <td><form action={toggleSource}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="active" value={s.active ? "false" : "true"} /><button className="btn btn-s btn-sm" type="submit">{s.active ? "Pause" : "Resume"}</button></form></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </>
      ) : (
        <>
          {tab === "companies" ? (
            <form className="adm-tabs" style={{ alignItems: "center" }}>
              <input type="hidden" name="tab" value="companies" />
              <input name="q" defaultValue={q} placeholder="Search by name" className="field" style={{ maxWidth: 260, padding: "8px 14px", fontSize: 15 }} />
              <select name="show" defaultValue={show} className="field" style={{ maxWidth: 160, padding: "8px 14px", fontSize: 15 }}><option value="approved">Approved</option><option value="pending">To review</option><option value="rejected">Rejected</option></select>
              <button className="btn btn-s btn-sm" type="submit">Search</button>
            </form>
          ) : null}
          {tab === "review" ? <p className="adm-sub" style={{ marginBottom: 12 }}>Approving a company that has a partner program page also publishes it in the directory straight away. You can edit or unpublish it later in Programs.</p> : null}
          {tab === "review" && isSuper && pending > 0 ? <form action={approveConfident} style={{ marginBottom: 14 }}><Submit label="Approve everything with confidence 80 or more" busy="Approving" cls="btn-s" /></form> : null}
          {rows.length === 0 ? <div className="adm-empty">{tab === "review" ? "Nothing to review. Run a batch, or add sources." : "Nothing found."}</div> : (
            <form action={reviewMany.bind(null, "approve")}>
              <input type="hidden" name="tab" value={tab} /><input type="hidden" name="show" value={show} /><input type="hidden" name="q" value={q} />
              <div style={{ overflowX: "auto" }}><table className="adm-table">
                <thead><tr>{tab === "review" ? <th><SelectAll /></th> : null}<th>Action</th><th>Company</th><th>Partner type</th><th>Categories</th><th>Serves</th><th>Partner program</th><th>Conf.</th><th>{tab === "review" ? "Source" : "Status"}</th></tr></thead>
                <tbody>{rows.map((c) => (
                  <tr key={c.id}>
                    {tab === "review" ? <td><input type="checkbox" name="id" value={c.id} aria-label={`Select ${c.name}`} /></td> : null}
                    <td style={{ whiteSpace: "nowrap" }}>
                      {c.status !== "approved" ? <ActButton label="Approve" busy="Saving" cls="btn-p" action={reviewOne.bind(null, "approve", c.id)} /> : null}{" "}
                      {c.status !== "rejected" ? <ActButton label="Reject" busy="Saving" cls="btn-s" action={reviewOne.bind(null, "reject", c.id)} /> : null}
                    </td>
                    <td><a href={c.website} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>{c.name}</a><br /><span className="adm-sub">{c.domain}{c.country ? ` · ${c.country}` : ""}</span>{c.description ? <div className="adm-sub">{c.description}</div> : null}</td>
                    <td>{c.partner_types.join(", ")}{c.subtype ? <><br /><span className="adm-sub">{c.subtype}</span></> : null}</td>
                    <td>{c.categories.join(", ") || "none"}</td>
                    <td>{[...c.serves_sizes, ...c.engages_at].join(", ") || "unknown"}</td>
                    <td>{c.has_program ? (c.program_url ? <a href={c.program_url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Yes</a> : "Yes") : c.has_program === false ? "No page found" : "Unclear"}</td>
                    <td>{c.confidence ?? ""}</td>
                    <td>{tab === "review" ? (c.source_url ? hostOf(c.source_url) : "") : <span className={`adm-pill ${pillClass(c.status)}`}>{c.status === "pending" ? "To review" : c.status[0].toUpperCase() + c.status.slice(1)}</span>}</td>
                  </tr>
                ))}</tbody>
              </table></div>
              {tab === "review" ? <div style={{ display: "flex", gap: 10, marginTop: 16 }}><ActButton label="Approve selected" busy="Saving" cls="btn-p" action={reviewMany.bind(null, "approve")} /><ActButton label="Reject selected" busy="Saving" cls="btn-s" action={reviewMany.bind(null, "reject")} /></div> : null}
            </form>
          )}
          <div style={{ display: "flex", gap: 16, marginTop: 18, fontSize: 15 }}>
            {page > 1 && <Link href={qs(page - 1)} style={{ textDecoration: "underline" }}>Previous</Link>}
            <span style={{ color: "var(--g500)" }}>Page {page} of {pages}, {total} companies</span>
            {page < pages && <Link href={qs(page + 1)} style={{ textDecoration: "underline" }}>Next</Link>}
          </div>
        </>
      )}
    </div>
  );
}
