import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { BuilderCta } from "@/components/BuilderCta";
import { Tile } from "@/components/Tile";
import { companyDescription } from "@/lib/describe";
import { getPrograms, getProgram, getSimilar, getCategoryStats, listingTags, isThin } from "@/lib/programs";
import { isAi } from "@/lib/ai";
import { hubForCategory } from "@/lib/hubs";
import { Toby } from "@/components/Toby";
import { aboutIsNew, glance, listingFaqs, rateText, T } from "@/lib/listingSeo";

export const revalidate = 604800;

export async function generateStaticParams() {
  const all = await getPrograms();
  return all.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProgram(slug);
  if (!p) return {};
  if (p.no_public_program) {
    return {
      title: `${p.company}: how to partner and who to contact | Partner2B Directory`,
      description: `${p.company} works with partners but does not publish program terms. See what it does and get in touch through its official page. Free on Partner2B Directory.`,
      alternates: { canonical: `/directory/${p.slug}` },
    };
  }
  const co = p.company;
  const cands = [`${co} partner program: commission, tiers, how to join`, `${co} partner program: tiers and how to join | Partner2B`, `${co} partner program | Partner2B`];
  const title = cands.find((t) => t.length <= 60) ?? cands[2];
  const paid = p.commission_models.filter((m) => m !== "Not published").map((m) => m.toLowerCase());
  const types = p.program_types.length ? p.program_types : [p.primary_type];
  const bits: string[] = [];
  bits.push(`${co} partner program for ${types.slice(0, 3).join(", ")} partners.`);
  if (p.tiers.length) {
    const names = p.tiers.map((t) => t.replace(/\s*\(.*$/, "").trim());
    const short = p.tiers.length <= 3 && names.every((n) => n.length > 0 && n.length <= 18);
    bits.push(`${p.tiers.length} tier${p.tiers.length > 1 ? "s" : ""}${short ? `: ${names.join(", ")}` : ""}.`);
  }
  if (paid.length) bits.push(`${paid.slice(0, 2).join(" and ").replace(/^./, (c) => c.toUpperCase())}.`);
  const feats = ["Deal registration", "Partner portal", "Training"].filter((f) => p.feature_tags.includes(f)).map((f) => f.toLowerCase());
  if (feats.length) bits.push(`Includes ${feats.join(", ")}.`);
  const tail = "How to join, from the official page.";
  let description = bits.join(" ");
  while (bits.length > 1 && description.length > 158) { bits.pop(); description = bits.join(" "); }
  if (description.length + tail.length + 1 <= 158) description += " " + tail;
  if (bits.length === 1) description = `${co} partner program: ${p.primary_type.toLowerCase()} partners, region, and how to join as published, with a link to the official page.`;
  return {
    title,
    description,
    alternates: { canonical: `/directory/${p.slug}` },
    ...(isThin(p) ? { robots: { index: false, follow: true } } : {}),
  };
}

const STAIR: [string, string, number][] = [
  ["#FFFFFF", "#0A0A0B", 0], ["#A8FF5C", "#0A0A0B", 4], ["#7C5CFF", "#FFFFFF", 8],
  ["#FFFFFF", "#0A0A0B", 12], ["#A8FF5C", "#0A0A0B", 16], ["#7C5CFF", "#FFFFFF", 20],
];
const monthYear = (d: string) => new Date(d).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const splitTier = (t: string): [string, string] => {
  const m = /^(.*?)\s*\((.*)\)\s*$/.exec(t);
  return m ? [m[1].trim(), m[2].trim()] : [t.trim(), ""];
};

export default async function ProgramPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProgram(slug);
  if (!p) notFound();
  const [similar, stats] = await Promise.all([getSimilar(p), getCategoryStats(p.product_category)]);
  const faqs = listingFaqs(p);
  const hub = hubForCategory(p.product_category);
  const t = T(p);
  const co = p.company;
  const rate = rateText(p);
  const models = p.commission_models.filter((m) => m !== "Not published");
  const read = !!t; // the official page was read and terms are shown
  const tiers = p.tiers.map(splitTier);
  const benefits = p.benefits ?? [];
  const dp = (p.deep ?? {}) as { steps?: string[]; partners?: string[]; tier_details?: { name: string; requirement: string }[]; cookie_days?: number; min_payout?: string; payout_schedule?: string };
  const steps = p.how_it_works?.length ? p.how_it_works : Array.isArray(dp.steps) && dp.steps.length >= 3 ? dp.steps : [];
  // Tier requirements: only text that states something measurable, never a description of the tier.
  const REQ = /\d|certif|revenue|volume|pipeline|deals?|customers?|agreement|vetting|training|accredit|specializ|quota|referr(?:al|ed)s?\b/i;
  // Tier names are matched loosely: "Premier" matches "Premier Partner", "Tier 2 Gold" matches "Gold".
  const tkey = (n: string) => n.toLowerCase().replace(/\b(partners?|program|tier|level|members?)\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const reqOf = (name: string) => {
    const k = tkey(name);
    if (!k) return "";
    const hit = (dp.tier_details ?? []).find((x) => { const d = tkey(x.name); return d && (d === k || d.split(" ").includes(k) || k.split(" ").includes(d)) && REQ.test(x.requirement) && x.requirement.length <= 110; });
    return hit?.requirement ?? "";
  };
  // Partners named on the program page: real company names only, not partner types.
  const TYPEWORD = /^(technology|consult\w*|system integrators?|resellers?|value.?added resellers?|agenc\w+|isvs?|msps?|channel|referral|advisory|services?|strategic|alliances?|partners?|integrators?|distributors?|oems?|marketplaces?|solutions?)\b/i;
  const partnerNames = [...new Set((dp.partners ?? []).filter((n) => !co.toLowerCase().startsWith(n.toLowerCase()) && n.length >= 2 && n.length <= 40 && n.split(" ").length <= 5 && !TYPEWORD.test(n) && !/\b(technology|channel|services|consulting|strategic|alliance|partners?)$/i.test(n)))];
  const who = t && Array.isArray(t.who) && t.who.length ? (t.who as string[]).join(", ") : "";
  const regions = t && Array.isArray(t.regions) ? (t.regions as string[]).filter((r) => r !== "Global") : [];
  const accepting = t && typeof t.accepting === "string" ? t.accepting : "";
  const comm = (t?.commission ?? {}) as { text?: string; pct_min?: number; pct_max?: number };
  const pctText = typeof comm.pct_min === "number" ? (typeof comm.pct_max === "number" && comm.pct_max !== comm.pct_min ? `${comm.pct_min}% to ${comm.pct_max}%` : `${comm.pct_min}%`) : "";
  const payType = t ? ({ recurring: "Recurring", one_time: "One time", limited: "Limited period" } as Record<string, string>)[String(t.payment)] ?? "" : "";
  const checked = p.verified_at ? monthYear(p.verified_at) : "";
  const noRate = "Not published";

  // Key facts: every row has a value or says it is not published
  const facts: [string, string, boolean][] = [];
  if (!p.no_public_program) {
    facts.push(["Commission", rate || (models.length ? `${models.join(", ")}, rate not published` : noRate), !rate]);
  }
  if (!p.no_public_program && p.program_types.length) facts.push(["Program type", p.program_types.join(", "), false]);
  facts.push([p.no_public_program ? "Partner type" : "Who can join", who || p.program_types.join(", "), false]);
  if (accepting) facts.push(["New partners", accepting, false]);
  if (tiers.length) facts.push(["Tiers", `${tiers.length} tier${tiers.length > 1 ? "s" : ""}`, false]);
  if (t && typeof t.marketing_support === "boolean") facts.push(["Marketing support", t.marketing_support ? "Yes" : "No", false]);
  if (t && t.deal_registration === true) facts.push(["Deal registration", "Yes", false]);
  if (t && t.mdf === true) facts.push(["MDF", "Yes", false]);
  if (read && !p.no_public_program) facts.push(["Joining fee", typeof t!.fees === "string" ? (t!.fees as string) : noRate, typeof t!.fees !== "string"]);
  facts.push(["Region", regions.length ? regions.join(", ") : p.region, false]);
  facts.push(["Category", p.product_category, false]);
  if (p.no_public_program) facts.push(["Terms", "On request, contact the company", false]);

  // Commission and payouts block
  const payRows: [string, string][] = [];
  if (pctText) payRows.push(["Rate", pctText]);
  if (payType) payRows.push(["Payment", payType]);
  if (t && typeof t.duration === "string") payRows.push(["Duration", t.duration]);
  if (t && typeof t.payout === "string") payRows.push(["Payout", t.payout]);
  if (dp.payout_schedule && !payRows.some(([k]) => k === "Payout")) payRows.push(["Payout timing", dp.payout_schedule]);
  if (dp.min_payout) payRows.push(["Minimum payout", dp.min_payout]);
  if (typeof dp.cookie_days === "number") payRows.push(["Tracking window", `${dp.cookie_days} days`]);

  // How it compares
  const showCompare = !p.no_public_program && stats.total >= 8 && (tiers.length > 0 || !!rate || !!payType);
  const statCards: { n: number; l: string; bg: string; fg: string }[] = [
    { n: stats.total, l: `programs in ${p.product_category}`, bg: "#FFFFFF", fg: "#0A0A0B" },
    ...(stats.tiers ? [{ n: stats.tiers, l: "publish partner tiers", bg: "#A8FF5C", fg: "#0A0A0B" }] : []),
    ...(stats.recurring ? [{ n: stats.recurring, l: "state recurring commission", bg: "#7C5CFF", fg: "#FFFFFF" }] : []),
    ...(stats.pct ? [{ n: stats.pct, l: "publish a percentage rate", bg: "#FFFFFF", fg: "#0A0A0B" }] : []),
  ];
  const sits: [string, string][] = [["Publishes partner tiers", tiers.length ? `Yes, ${tiers.length} tiers` : "No"]];
  if (read) {
    sits.push(["Publishes a commission rate", rate ? "Yes" : "No"]);
    sits.push(["Recurring commission", payType === "Recurring" ? "Yes" : payType ? "No" : "Not stated"]);
    if (typeof t!.marketing_support === "boolean") sits.push(["Marketing support", t!.marketing_support ? "Yes" : "No"]);
    if (accepting) sits.push(["New partners", accepting]);
  }

  const wide = (h: string) => <h2 className="sectitle" style={{ fontSize: "clamp(24px,2.6vw,34px)" }}>{h}</h2>;
  const bodyP: React.CSSProperties = { margin: "20px 0 0", maxWidth: 640, fontSize: 19, lineHeight: 1.6, fontWeight: 400 };

  return (
    <div style={{ overflow: "hidden" }}>
      <div style={{ position: "relative" }}>
        <Nav />
        <div className="wrap" style={{ padding: "8px var(--margin) clamp(36px,7vw,70px)" }}>
          <div style={{ fontSize: 15, fontWeight: 400, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link href="/directory" style={{ textDecoration: "underline" }}>Directory</Link><span>/</span>
            {isAi(p) && (<><Link href="/ai" style={{ textDecoration: "underline" }}>AI programs</Link><span>/</span></>)}
            {hub ? <Link href={`/partner-programs/${hub.slug}`} style={{ textDecoration: "underline" }}>{p.product_category}</Link> : <span>{p.product_category}</span>}<span>/</span><span>{co}</span>
          </div>
          <div style={{ display: "flex", gap: "clamp(28px,4vw,60px)", alignItems: "flex-start", flexWrap: "wrap", marginTop: 28 }}>
            <div style={{ flex: "1 1 520px", minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
                <Tile type={p.primary_type} size={96} domain={p.domain} />
                <h1 style={{ fontWeight: 400, fontSize: "clamp(22px,2.7vw,40px)", lineHeight: 1.15, letterSpacing: 0, flex: "1 1 280px" }}>{co} {p.no_public_program ? "partnerships" : "partner program"}</h1>
              </div>
              {p.product_note && <div style={{ marginTop: 14, fontSize: 19, fontWeight: 400 }}>{p.product_note}</div>}
              <p style={{ margin: "22px 0 0", maxWidth: 640, fontSize: 20, lineHeight: 1.55, fontWeight: 400 }}>{p.description}</p>
              <div style={{ marginTop: 24, display: "flex", gap: 10, flexWrap: "wrap" }}>
                {isAi(p) && <span className="aibadge" style={{ alignSelf: "center" }}>AI</span>}
                {p.program_types.map((x) => (<span key={x} className="pill">{x}</span>))}
                <span className="tag">{p.region}</span>
                {listingTags(p).map((x) => (
                  <span key={x.label} className="pill" style={x.label.startsWith("Checked") ? { background: "#7C5CFF", color: "#fff" } : x.kind === "company" ? undefined : { background: "#ECECEE", color: "#4A4B51" }}>{x.label}</span>
                ))}
              </div>
              <div style={{ marginTop: 32, display: "flex", gap: 14, flexWrap: "wrap" }}>
                <a href={p.program_url} target="_blank" rel="noopener noreferrer" className="btn btn-p" style={{ minWidth: 270, textAlign: "center" }}>
                  {p.no_public_program ? `Contact ${co}` : "Visit the official page"}
                </a>
                <Link href={hub ? `/partner-programs/${hub.slug}` : "/directory"} className="btn btn-s" style={{ minWidth: 270, textAlign: "center" }}>Compare programs</Link>
              </div>
            </div>
            <aside className="facts cut" style={{ flex: "0 1 460px", minWidth: 0, maxWidth: "100%" }}>
              <h2 style={{ fontSize: 22, fontWeight: 400, letterSpacing: 0 }}>{p.no_public_program ? "Company facts" : "Key facts"}</h2>
              <dl style={{ margin: 0 }}>
                {facts.map(([k, v, np]) => (
                  <span key={k} style={{ display: "contents" }}><dt>{k}</dt><dd style={np ? { color: "#6A6B71" } : undefined}>{v}</dd></span>
                ))}
              </dl>
            </aside>
          </div>
        </div>
      </div>

      <div className="wrap" style={{ padding: "clamp(20px,4vw,40px) var(--margin) 0" }}>
        {/* At a glance and commission */}
        <div style={{ display: "flex", gap: "clamp(32px,5vw,70px)", flexWrap: "wrap" }}>
          <section style={{ flex: "1 1 440px", minWidth: 0 }}>
            {wide("At a glance")}
            <p style={bodyP}>{glance(p)}</p>
          </section>
          {!p.no_public_program && (
            <section style={{ flex: "1 1 440px", minWidth: 0 }}>
              {wide("Commission and payouts")}
              <p style={bodyP}>
                {rate ? `${co} states its commission as: ${rate}. ` : models.length ? `${co} pays partners through ${models.join(", ").toLowerCase()} and does not publish exact rates. ` : `${co} does not publish commission rates on its program page. `}
                {read && !rate ? "" : ""}Check the official page for current terms.
              </p>
              {payRows.length > 0 && (
                <div className="card cut" style={{ marginTop: 22, ["--c" as string]: "24px" }}>
                  <dl style={{ margin: 0 }} className="facts-in">
                    {payRows.map(([k, v], i) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 20, padding: "11px 0", borderTop: i ? "2px solid #ECECEE" : 0, fontSize: 17 }}><span style={{ color: "#6A6B71" }}>{k}</span><span style={{ textAlign: "right" }}>{v}</span></div>
                    ))}
                  </dl>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Tiers: the staircase */}
      {tiers.length >= 2 && (
        <section style={{ marginTop: "clamp(60px,8vw,90px)" }}>
          <div className="wrap">
            {wide("Partner tiers")}
            <p style={{ ...bodyP, maxWidth: 760 }}>{co} has {tiers.length} partner tiers. Partners move up as they meet the requirements on the official page.</p>
          </div>
          <div style={{ marginTop: 36 }}>
            {tiers.slice(0, 6).map(([name, note0], i) => {
              const note = note0 || reqOf(name);
              const [bg, tx, ind] = STAIR[i];
              return (
                <div key={name + i} className="stair" style={{ background: bg, color: tx, marginLeft: `${ind}%` }}>
                  <span style={{ fontSize: 15, fontWeight: 400, width: 28 }}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="stairname" style={{ flex: 1, fontFamily: "'Michroma',sans-serif", fontSize: 26, WebkitTextStroke: "1.2px currentColor" }}>{name}</span>
                  {note && <span className="staircnt" style={{ fontSize: 16, fontWeight: 400, textAlign: "right" }}>{note}</span>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* What partners get: the big block */}
      {benefits.length > 0 && (
        <section className="wrap" style={{ marginTop: "clamp(60px,8vw,90px)" }}>
          <div className="cut" style={{ background: "#ECECEE", color: "#0A0A0B", padding: "clamp(28px,5vw,56px)", ["--c" as string]: "44px" }}>
            <h2 style={{ fontSize: "clamp(26px,3vw,40px)", fontWeight: 400, letterSpacing: 0 }}>What partners get</h2>
            <p style={{ margin: "14px 0 0", fontSize: 19, color: "#4A4B51", maxWidth: 700 }}>The benefits {co} lists for its partners.</p>
            <div style={{ marginTop: 36, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", gap: "30px 48px" }}>
              {benefits.map((b, i) => (
                <div key={b + i} style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
                  <span className="ig-num">{i + 1}</span>
                  <span style={b.length > 70 ? { fontSize: 19, lineHeight: 1.45, fontWeight: 400, paddingTop: 8 } : { fontFamily: "'Michroma',sans-serif", fontSize: 19, lineHeight: 1.35, WebkitTextStroke: ".6px currentColor", paddingTop: 6 }}>{b}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How it works and who can join */}
      {(steps.length > 0 || who || accepting || regions.length > 0 || p.requirements) && (
        <div className="wrap" style={{ marginTop: "clamp(60px,8vw,90px)", display: "flex", gap: "clamp(32px,5vw,70px)", flexWrap: "wrap" }}>
          {steps.length > 0 && (
            <section style={{ flex: "1 1 440px", minWidth: 0 }}>
              {wide("How it works")}
              <div style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 20 }}>
                {steps.map((st, i) => (
                  <div key={i} style={{ display: "flex", gap: 18, alignItems: "center" }}>
                    <span className="ig-num">{i + 1}</span>
                    <span style={{ fontSize: 19, lineHeight: 1.45, fontWeight: 400 }}>{st}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
          {(who || accepting || regions.length > 0 || p.requirements) && (
            <section style={{ flex: "1 1 440px", minWidth: 0 }}>
              {wide("Who can join")}
              <p style={bodyP}>
                {who ? `Open to ${who.toLowerCase()}. ` : `Built for ${p.program_types.join(", ").toLowerCase()} partners. `}
                {regions.length > 0 ? `Accepted regions: ${regions.join(", ")}. ` : p.region === "Global" ? "" : `Region: ${p.region}. `}
                {accepting ? `New partners: ${accepting.toLowerCase()}.` : ""}
              </p>
              {p.requirements && (
                <div className="callout" style={{ marginTop: 22, marginBottom: 0 }}>
                  <span className="callout-label">Requirements</span>
                  <p>{p.requirements}</p>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Partners named on the program page */}
      {partnerNames.length >= 4 && (
        <section className="wrap" style={{ marginTop: "clamp(60px,8vw,90px)" }}>
          {wide(`Partners of ${co}`)}
          <p style={{ ...bodyP, maxWidth: 760 }}>Companies {co} names as its partners on the official page.</p>
          <div style={{ marginTop: 28, display: "flex", flexWrap: "wrap", gap: 10 }}>
            {partnerNames.slice(0, 24).map((n) => <span key={n} className="pill" style={{ fontSize: 17, padding: "10px 18px", background: "#FFFFFF" }}>{n}</span>)}
            {partnerNames.length > 24 && <span className="pill" style={{ fontSize: 17, padding: "10px 18px", background: "#A8FF5C", color: "#0A0A0B" }}>and {partnerNames.length - 24} more</span>}
          </div>
        </section>
      )}

      {/* About, only when it says something new */}
      {(aboutIsNew(p) || p.no_public_program) && (
        <section className="wrap" style={{ marginTop: "clamp(60px,8vw,90px)" }}>
          {wide(p.no_public_program ? `How to partner with ${co}` : `About ${co}`)}
          <p style={{ ...bodyP, maxWidth: 760 }}>{p.no_public_program ? `${co} does not publish partner program terms such as tiers or commission. Agencies, consultancies and service firms usually agree the terms with each partner, so the way to learn more is to get in touch through the official page.` : companyDescription(p)}</p>
        </section>
      )}

      {/* How it compares */}
      {showCompare && (
        <section className="wrap" style={{ marginTop: "clamp(60px,8vw,90px)" }}>
          {wide(`How it compares in ${p.product_category}`)}
          <p style={{ ...bodyP, maxWidth: 760 }}>Counts come from the Partner2B directory. Terms counts cover programs whose official page we have read.</p>
          <div style={{ marginTop: 34, display: "flex", gap: "clamp(28px,4vw,60px)", flexWrap: "wrap", alignItems: "flex-start" }}>
            <div style={{ flex: "1 1 440px", maxWidth: 620, display: "flex", flexDirection: "column", gap: 16 }}>
              {statCards.map((s, i) => (
                <div key={s.l} className="cut stat" style={{ background: s.bg, color: s.fg, marginLeft: i * 40, whiteSpace: "normal", alignItems: "center" }}>
                  <span className="statn">{s.n}</span>
                  <span className="statl">{s.l}</span>
                </div>
              ))}
            </div>
            <div className="facts cut" style={{ flex: "1 1 380px", minWidth: 0 }}>
              <h3 style={{ fontSize: 20, letterSpacing: 0 }}>Where {co} sits</h3>
              <dl style={{ margin: 0 }}>
                {sits.map(([k, v]) => (<span key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></span>))}
              </dl>
            </div>
          </div>
        </section>
      )}

      {/* Similar programs */}
      {similar.length > 0 && (
        <section className="wrap" style={{ marginTop: "clamp(60px,8vw,90px)" }}>
          {wide(`Similar programs in ${p.product_category}`)}
          <div style={{ marginTop: 30, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 16 }}>
            {similar.map((r) => {
              const rt = r.commission_models.filter((m) => m !== "Not published").join(", ");
              return (
                <Link key={r.id} href={`/directory/${r.slug}`} className="card cut" style={{ display: "block" }}>
                  <Tile type={r.primary_type} size={56} domain={r.domain} />
                  <div style={{ marginTop: 14, fontFamily: "'Michroma',sans-serif", fontSize: 20, letterSpacing: 0 }}>{r.company}</div>
                  <div className="desc" style={{ minHeight: 48 }}>{r.description}</div>
                  <div style={{ marginTop: 14, fontSize: 15, color: "#4A4B51", borderTop: "2px solid #ECECEE", paddingTop: 12, display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <span>Commission</span><span style={{ textAlign: "right", color: "#0A0A0B" }}>{rt || "Not published"}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="wrap" style={{ marginTop: "clamp(60px,8vw,90px)" }}>
        {wide("Questions and answers")}
        <div style={{ marginTop: 30, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,440px),1fr))", gap: "10px clamp(32px,5vw,70px)" }}>
          {faqs.map((x) => (
            <div key={x.q} style={{ padding: "20px 0", borderTop: "1px solid rgba(236,236,238,.25)" }}>
              <h3 style={{ fontSize: 18, lineHeight: 1.4, WebkitTextStroke: ".5px currentColor" }}>{x.q}</h3>
              <p style={{ margin: "10px 0 0", fontSize: 18, lineHeight: 1.6, fontWeight: 400, color: "#ECECEE" }}>{x.a}</p>
            </div>
          ))}
        </div>
        {hub && <p style={{ marginTop: 24, fontSize: 18 }}>Compare with other programs: <Link href={`/partner-programs/${hub.slug}`} style={{ textDecoration: "underline" }}>{p.product_category} partner programs</Link></p>}
      </section>

      {/* Claim and sources */}
      <section className="wrap" style={{ marginTop: "clamp(60px,8vw,90px)", paddingBottom: "clamp(50px,8vw,100px)", display: "flex", gap: "clamp(28px,4vw,60px)", flexWrap: "wrap", alignItems: "center" }}>
        <div className="bldbox cut" style={{ flex: "1.3 1 520px", minWidth: 0, ["--c" as string]: "44px", flexWrap: "nowrap" }}>
          <div className="bldtext">
            <h2 style={{ fontSize: "clamp(22px,2.4vw,32px)", marginTop: 0 }}>Is this your program?</h2>
            <p>Claim the listing for free to add your own rates, tiers and onboarding steps.</p>
            <Link href={`/claim?listing=${p.slug}`} className="btn btn-s" style={{ marginTop: 24 }}>Claim this listing</Link>
          </div>
          <div aria-hidden="true" className="plnexttoby" style={{ alignSelf: "flex-end", margin: "0 0 clamp(-64px,-4vw,-28px)", flex: "0 0 auto" }}><Toby height={170} rows={28} glasses animate={false} /></div>
        </div>
        <div style={{ flex: "1 1 360px", minWidth: 0 }}>
          {wide("Sources and freshness")}
          <p style={bodyP}>
            {p.company_updated_at ? `Terms provided by ${co} and updated ${monthYear(p.company_updated_at)}. ` : "Compiled from public sources. "}
            {checked ? `We last checked the official page in ${checked}. ` : ""}
            Spotted a change? <Link href={`/claim?listing=${p.slug}`} style={{ textDecoration: "underline" }}>Report a correction</Link> and we update the page.
          </p>
          <a href={p.program_url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 14, textDecoration: "underline", fontSize: 17 }}>Official page</a>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              { "@type": "Organization", name: co, ...(p.domain ? { url: `https://${p.domain}` } : {}), description: p.description || companyDescription(p) },
              { "@type": "BreadcrumbList", itemListElement: [
                { "@type": "ListItem", position: 1, name: "Directory", item: "https://partner2b.com/directory" },
                ...(hub ? [{ "@type": "ListItem", position: 2, name: p.product_category, item: `https://partner2b.com/partner-programs/${hub.slug}` }] : []),
                { "@type": "ListItem", position: hub ? 3 : 2, name: co },
              ] },
              { "@type": "FAQPage", mainEntity: faqs.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
            ],
          }).replace(/</g, "\\u003c"),
        }}
      />
      <BuilderCta images={false} />
      <Footer />
    </div>
  );
}
