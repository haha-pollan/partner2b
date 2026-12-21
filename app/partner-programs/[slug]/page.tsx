import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { BuilderCta } from "@/components/BuilderCta";
import { GuideLinks } from "@/components/GuideLinks";
import { hubGuides } from "@/lib/guides";
import { AiRow } from "@/components/AiRow";
import { getPrograms } from "@/lib/programs";
import { HUBS, hubBySlug, hubFacts, hubFaqs, hubParam, inHub } from "@/lib/hubs";

export const revalidate = 604800;
export const dynamicParams = false;
export function generateStaticParams() { return HUBS.map((h) => ({ slug: h.slug })); }

const SHOW = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const h = hubBySlug((await params).slug);
  if (!h) return {};
  const all = await getPrograms();
  const n = inHub(all, h).length;
  return {
    title: `${h.h1}: ${n} programs compared | Partner2B`,
    description: `${n} ${h.h1.toLowerCase()} in one directory, with commission, tiers and how to join as published by each company. Free on Partner2B.`,
    alternates: { canonical: `/partner-programs/${h.slug}` },
  };
}

export default async function HubPage({ params }: { params: Promise<{ slug: string }> }) {
  const h = hubBySlug((await params).slug);
  if (!h) notFound();
  const all = await getPrograms();
  const list = inHub(all, h);
  const f = hubFacts(list, h);
  const qa = hubFaqs(list, h);
  const shown = list.slice(0, SHOW);
  const ld = [
    { "@context": "https://schema.org", "@type": "ItemList", name: h.h1, itemListElement: shown.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.company, url: `https://partner2b.com/directory/${p.slug}` })) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: qa.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
  ];
  return (
    <div style={{ overflow: "hidden" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div style={{ position: "relative" }}>
        <Nav />
        <div className="wrap" style={{ padding: "8px var(--margin) clamp(36px,9vw,80px)" }}>
          <div style={{ fontSize: 15, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link href="/directory" style={{ textDecoration: "underline" }}>Directory</Link><span>/</span>
            <Link href="/partner-programs" style={{ textDecoration: "underline" }}>Browse by topic</Link><span>/</span><span>{h.name}</span>
          </div>
          <h1 className="h1big" style={{ marginTop: 24 }}>{h.h1}</h1>
          <p style={{ margin: "24px 0 0", maxWidth: 760, fontSize: 21, lineHeight: 1.5, fontWeight: 400 }}>{h.intro}</p>
        </div>
      </div>
      <div style={{ position: "relative", padding: "clamp(36px,9vw,80px) 0 clamp(36px,9vw,96px)" }}>
        <div className="wrap">
          {f.n > 0 && (
            <section style={{ marginBottom: 56, maxWidth: 820 }}>
              <h2 style={{ fontWeight: 400, fontSize: 34, letterSpacing: 0 }}>At a glance</h2>
              <ul style={{ margin: "20px 0 0", paddingLeft: 22, fontSize: 20, lineHeight: 1.7, fontWeight: 400 }}>
                {f.lines.map((l) => (<li key={l}>{l}</li>))}
              </ul>
              <p style={{ margin: "14px 0 0", fontSize: 15, color: "#55565B" }}>Based on public information listed in the Partner2B directory.</p>
            </section>
          )}
          <h2 style={{ fontWeight: 400, fontSize: 34, letterSpacing: 0 }}>{f.n} programs</h2>
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            {shown.map((p) => (<AiRow key={p.id} p={p} />))}
          </div>
          {list.length > SHOW && (
            <p style={{ marginTop: 28, fontSize: 19 }}>
              Showing {SHOW} of {list.length}. <Link href={`/directory?${hubParam(h)}`} style={{ textDecoration: "underline" }}>Browse all {list.length} in the directory</Link>
            </p>
          )}
          <section style={{ marginTop: 72, maxWidth: 820 }}>
            <h2 style={{ fontWeight: 400, fontSize: 34, letterSpacing: 0 }}>Frequently asked questions</h2>
            {qa.map((x) => (
              <div key={x.q} style={{ marginTop: 28 }}>
                <h3 style={{ fontWeight: 400, fontSize: 21, lineHeight: 1.3 }}>{x.q}</h3>
                <p style={{ margin: "10px 0 0", fontSize: 19, lineHeight: 1.6, fontWeight: 400 }}>{x.a}</p>
              </div>
            ))}
          </section>
          <section style={{ marginTop: 56 }}>
            <GuideLinks slugs={hubGuides(h.slug)} mt={0} />
          </section>
          <section style={{ marginTop: 56 }}>
            <h2 style={{ fontWeight: 400, fontSize: 26, letterSpacing: 0 }}>More to browse</h2>
            <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
              {HUBS.filter((x) => x.slug !== h.slug).map((x) => (<Link key={x.slug} href={`/partner-programs/${x.slug}`} className="chip">{x.name}</Link>))}
            </div>
          </section>
        </div>
      </div>
      <BuilderCta images={false} />
      <Footer />
    </div>
  );
}
