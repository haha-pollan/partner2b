import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { BuilderCta } from "@/components/BuilderCta";
import { Cover } from "@/components/Cover";
import { getArticle, getArticles, dateLabel } from "@/lib/articles";
import { enhance } from "@/lib/enhance";
import { HUBS } from "@/lib/hubs";

export const revalidate = 604800;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return {};
  return {
    title: `${a.title} | Partner2B`,
    description: a.description ?? undefined,
    alternates: { canonical: `/post/${a.slug}` },
    openGraph: { title: a.title, description: a.description ?? undefined, type: "article", publishedTime: a.published_at, url: `/post/${a.slug}` },
    twitter: { card: "summary", title: a.title, description: a.description ?? undefined },
  };
}

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();
  const list = await getArticles();
  const idx = list.findIndex((x) => x.slug === a.slug);
  const more = list.map((x, i) => ({ ...x, i })).filter((x) => x.slug !== a.slug).slice(0, 3);
  const html = a.content_html ?? "";
  const plain = (h: string) => h.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
  // Optional byline: <p class="byline">By Name, role. ...</p> becomes a Person author
  const by = html.match(/<p class="byline">\s*By ([^,.<]+)(?:,\s*([^.<]+))?/i);
  const author = by
    ? { "@type": "Person", name: by[1].trim(), ...(by[2] ? { jobTitle: by[2].trim() } : {}), worksFor: { "@type": "Organization", name: "Partner2B" } }
    : { "@type": "Organization", name: "Partner2B" };
  // FAQ block: every h3 after an h2 named FAQ becomes a Question with the following paragraphs as the answer
  const faqSection = html.split(/<h2[^>]*>\s*(?:faq|frequently asked questions)[^<]*<\/h2>/i)[1]?.split(/<h2[\s>]/i)[0];
  const faq = faqSection
    ? faqSection.split(/<h3[^>]*>/i).slice(1).map((part) => {
        const [q, ...rest] = part.split(/<\/h3>/i);
        return { "@type": "Question", name: plain(q), acceptedAnswer: { "@type": "Answer", text: plain(rest.join("")) } };
      }).filter((x) => x.name && x.acceptedAnswer.text)
    : [];
  // Give every h2 an anchor id and build the "In this article" list from them
  const toc: { id: string; title: string }[] = [];
  const body = enhance(html).replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (m, attrs: string, inner: string) => {
    const title = plain(inner);
    if (!title) return m;
    let id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "section";
    while (toc.some((t) => t.id === id)) id += "-x";
    toc.push({ id, title });
    return /\sid=/i.test(attrs) ? m : `<h2${attrs} id="${id}">${inner}</h2>`;
  });
  const url = `https://partner2b.com/post/${a.slug}`;
  // Optional "Updated 9 December 2026" in the byline becomes dateModified (falls back to the published date)
  const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const upd = html.match(/<p class="byline">[^<]*?Updated (\d{1,2}) ([A-Za-z]+) (\d{4})/i);
  const mi = upd ? MONTHS.indexOf(upd[2].toLowerCase()) : -1;
  const modified = upd && mi >= 0 ? `${upd[3]}-${String(mi + 1).padStart(2, "0")}-${upd[1].padStart(2, "0")}` : a.published_at;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: a.title,
        datePublished: a.published_at,
        dateModified: modified,
        description: a.description,
        author,
        publisher: { "@type": "Organization", name: "Partner2B", url: "https://partner2b.com" },
        mainEntityOfPage: url,
      },
      ...(faq.length ? [{ "@type": "FAQPage", mainEntity: faq }] : []),
    ],
  };
  return (
    <div style={{ overflow: "hidden" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div style={{ overflow: "hidden" }}>
        <div style={{ position: "relative" }}>
          <Nav />
          <div className="wrap" style={{ padding: "24px var(--margin) clamp(36px,9vw,80px)", display: "flex", gap: 48, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 520px", maxWidth: 760 }}>
              <Link href="/post" className="pill">All articles</Link>
              <h1 style={{ margin: "20px 0 0", fontWeight: 400, fontSize: "clamp(23px,2.9vw,40px)", letterSpacing: 0, lineHeight: 1.05 }}>{a.title}</h1>
              <p style={{ margin: "18px 0 0", fontSize: 16, fontWeight: 400 }}>{dateLabel(a.published_at)}</p>
            </div>
            <div style={{ flex: "0 0 380px", maxWidth: "100%", transform: "rotate(2deg)", marginTop: 16 }}>
              <Cover slug={a.slug} title={a.title} i={idx < 0 ? 0 : idx} />
            </div>
          </div>
        </div>
      </div>
      <section className="paper">
        <div className="wrap paperin">
          <article className="prose" dangerouslySetInnerHTML={{ __html: body }} />
          {toc.length > 2 ? (
            <aside className="toc" aria-label="In this article">
              <div className="toch">In this article</div>
              <ol>{toc.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.title}</a></li>)}</ol>
            </aside>
          ) : null}
        </div>
      </section>
      <section style={{ padding: "clamp(36px,9vw,70px) 0 0", color: "#ECECEE" }}>
        <div className="wrap">
          <h2 style={{ fontWeight: 400, fontSize: 31, letterSpacing: 0 }}>Browse partner programs</h2>
          <div style={{ marginTop: 24, display: "flex", gap: 10, flexWrap: "wrap" }}>
            {HUBS.map((h) => (<Link key={h.slug} href={`/partner-programs/${h.slug}`} className="chip">{h.name}</Link>))}
          </div>
        </div>
      </section>
      <section style={{ padding: "clamp(36px,9vw,90px) 0", color: "#ECECEE" }}>
        <div className="wrap">
          <h2 style={{ fontWeight: 400, fontSize: 31, letterSpacing: 0 }}>More articles</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 32, marginTop: 36 }}>
            {more.map((m) => (
              <Link key={m.slug} href={`/post/${m.slug}`} style={{ flex: "1 1 300px", maxWidth: 400, display: "flex", flexDirection: "column", gap: 14 }}>
                <Cover slug={m.slug} title={m.title} i={m.i} />
                <h3 className="cardtitle">{m.title}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section style={{ background: "#A8FF5C", color: "#0A0A0B", padding: "clamp(36px,9vw,80px) 0" }}>
        <div className="wrap" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 32, flexWrap: "wrap" }}>
          <h2 style={{ flex: "1 1 420px", fontWeight: 400, fontSize: "clamp(23px,3.1vw,38px)", letterSpacing: 0, lineHeight: 1.05 }}>Want to grow through partners?</h2>
          <Link href="/services" className="btn btn-s">See our services</Link>
        </div>
      </section>
      <BuilderCta images={false} />
      <Footer />
    </div>
  );
}
