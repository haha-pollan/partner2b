import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { Footer } from "@/components/Footer";
import { BuilderCta } from "@/components/BuilderCta";
import { BlogGrid } from "@/components/BlogGrid";
import { getArticles, dateLabel } from "@/lib/articles";

export const revalidate = 604800;
export const metadata: Metadata = {
  title: "Partner Marketing Blog | Partner Program Insights | Partner2B",
  description: "Partner marketing blog: B2B partner programs, partner ecosystems, co-marketing, co-selling, marketplaces and channel growth strategy.",
  alternates: { canonical: "/post" },
};

export default async function PostIndex() {
  const all = await getArticles();
  return (
    <div style={{ overflow: "hidden" }}>
      <PageHero layout="banner" title="Blog" accent="" sub="Practical articles on B2B partner programs, ecosystems and co-selling" />
      <section style={{ padding: "clamp(36px,9vw,90px) 0 clamp(36px,9vw,120px)" }}>
        <div className="wrap">
          <BlogGrid items={all.map((a, i) => ({ slug: a.slug, title: a.title, date: dateLabel(a.published_at), description: a.description, i }))} />
        </div>
      </section>
      <BuilderCta />
      <Footer />
    </div>
  );
}
