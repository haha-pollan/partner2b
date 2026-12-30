import type { Metadata } from "next";
import { normType } from "@/lib/formsConfig";
import { getPrograms } from "@/lib/programs";
import { JsonLd, SITE, crumbs } from "@/components/JsonLd";
import { DirectoryView, type SP } from "@/components/DirectoryView";
import { HUBS } from "@/lib/hubs";

export const revalidate = 604800;
const BASE_TITLE = "B2B partner programs: compare commissions and tiers | Partner2B";
const BASE_DESC = "Browse B2B partner programs: reseller, referral, technology, MSP and OEM. Filter by type, commission model, features and region, with links to official pages.";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = (await searchParams) as Record<string, string | string[] | undefined>;
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) || ""; };
  const keys = ["q", "type", "cat", "com", "feat", "region", "ai"].filter((k) => one(k));
  const page = Math.max(1, parseInt(one("page") || "1", 10) || 1);
  if (!keys.length && page === 1) return { title: BASE_TITLE, description: BASE_DESC, alternates: { canonical: "/directory" } };
  const parts = keys.map((k) => (k === "ai" ? "AI programs" : k === "type" ? normType(one(k)) : one(k)));
  const label = parts.join(", ");
  const tail = page > 1 ? ` (page ${page})` : "";
  const hub = keys.length === 1 && page === 1 ? HUBS.find((h) => (k0(keys[0]) === h.kind) && h.value === normType(one(keys[0]))) : undefined;
  return {
    title: `${label ? label + ": " : ""}partner programs${tail} | Partner2B Directory`,
    description: `${label ? `Partner programs filtered by ${label}` : "B2B partner programs"}${tail}, with commission, tiers and links to the official pages. Free on Partner2B Directory.`,
    alternates: { canonical: hub ? `/partner-programs/${hub.slug}` : "/directory" },
    robots: { index: false, follow: true },
  };
}
const k0 = (k: string) => (k === "cat" ? "category" : k === "type" ? "type" : k === "feat" ? "feature" : "");

export default async function DirectoryPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const all = await getPrograms();
  return (<>
    <JsonLd data={{ "@context": "https://schema.org", "@graph": [ { "@type": "CollectionPage", name: "B2B partner programs directory", url: `${SITE}/directory`, description: "Browse B2B partner programs by type, commission model, features and region, with links to official pages.", numberOfItems: all.length }, crumbs([["Partner2B", SITE], ["Directory", `${SITE}/directory`]]) ] }} />
    <DirectoryView sp={sp} pool={all} base="/directory" h1={["Browse partner", "programs"]} sub={`Compare ${all.length} B2B partner programs by commission, tiers and requirements, and find the reseller, referral or MSP program worth joining`} />
  </>);
}
