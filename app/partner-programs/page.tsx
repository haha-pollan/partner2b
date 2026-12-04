import Link from "next/link";
import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { BuilderCta } from "@/components/BuilderCta";
import { HUBS } from "@/lib/hubs";

export const revalidate = 604800;

export const metadata: Metadata = {
  title: "B2B partner programs by category and type | Partner2B",
  description: "Browse B2B partner programs by product category, program type, deal registration and partner portal. Commission, tiers and how to join as published by each company.",
  alternates: { canonical: "/partner-programs" },
};

const GROUPS: { title: string; kind: "category" | "type" | "feature" }[] = [
  { title: "By product category", kind: "category" },
  { title: "By program type", kind: "type" },
  { title: "By benefit", kind: "feature" },
];

export default function PartnerProgramsIndex() {
  return (
    <div style={{ overflow: "hidden" }}>
      <div style={{ position: "relative" }}>
        <Nav />
        <div className="wrap" style={{ padding: "8px var(--margin) clamp(36px,9vw,80px)" }}>
          <h1 className="h1big" style={{ marginTop: 24 }}>Partner programs by topic</h1>
          <p style={{ margin: "24px 0 0", maxWidth: 760, fontSize: 21, lineHeight: 1.5, fontWeight: 400 }}>Pick a category, a program type or a benefit to see the partner programs that match, with commission, tiers and how to join as each company publishes it.</p>
        </div>
      </div>
      <div style={{ padding: "clamp(36px,9vw,80px) 0 clamp(36px,9vw,96px)" }}>
        <div className="wrap">
          {GROUPS.map((g) => (
            <section key={g.kind} style={{ marginBottom: 48 }}>
              <h2 style={{ fontWeight: 400, fontSize: 30, letterSpacing: 0 }}>{g.title}</h2>
              <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
                {HUBS.filter((h) => h.kind === g.kind).map((h) => (<Link key={h.slug} href={`/partner-programs/${h.slug}`} className="chip">{h.name}</Link>))}
              </div>
            </section>
          ))}
          <p style={{ fontSize: 19 }}>Looking for one company? <Link href="/directory" style={{ textDecoration: "underline" }}>Search the full directory</Link>.</p>
        </div>
      </div>
      <BuilderCta images={false} />
      <Footer />
    </div>
  );
}
