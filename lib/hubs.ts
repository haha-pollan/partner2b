import type { Program } from "@/lib/programs";

// Landing pages for the directory: one per category, program type or feature.
// Copy is written from what the directory holds. Numbers on each page are counted from the listings.
export type Hub = {
  slug: string;
  kind: "category" | "type" | "feature";
  value: string; // product_category, program type or feature tag it filters on
  name: string; // page title without "partner programs"
  h1: string;
  intro: string;
  who: string;
};

export const HUBS: Hub[] = [
  { slug: "cybersecurity", kind: "category", value: "Cybersecurity", name: "Cybersecurity", h1: "Cybersecurity partner programs",
    intro: "Cybersecurity vendors run some of the most structured partner programs in B2B software. Most sell through resellers, distributors and managed security providers, so deal registration, certification and partner portals are common. This page lists the programs in the Partner2B directory, with the types, commission and tiers each vendor publishes.",
    who: "resellers, distributors, MSSPs, system integrators and technology partners" },
  { slug: "sales-and-crm", kind: "category", value: "Sales and CRM", name: "Sales and CRM", h1: "Sales and CRM partner programs",
    intro: "Sales and CRM platforms depend on agencies, consultants and integrators to implement their products. Their programs usually combine tiers, training and certification with a partner directory where customers find help. This page lists the programs in the Partner2B directory, with what each vendor publishes.",
    who: "implementation partners, agencies, consultants, resellers and app developers" },
  { slug: "data-and-analytics", kind: "category", value: "Data and analytics", name: "Data and analytics", h1: "Data and analytics partner programs",
    intro: "Data and analytics vendors work with consultancies and system integrators that build on their platforms, and with technology partners that connect to them. This page lists the programs in the Partner2B directory, with the types, tiers and commission each vendor publishes.",
    who: "consultancies, system integrators, resellers and technology partners" },
  { slug: "fraud-risk-and-compliance", kind: "category", value: "Fraud, risk and compliance", name: "Fraud, risk and compliance", h1: "Fraud, risk and compliance partner programs",
    intro: "Fraud, risk and compliance vendors partner with advisory firms, auditors, system integrators and resellers who bring them into regulated customers. This page lists the programs in the Partner2B directory, with what each vendor publishes about types, tiers and commission.",
    who: "advisory firms, auditors, system integrators, resellers and referral partners" },
  { slug: "cloud-and-infrastructure", kind: "category", value: "Cloud and infrastructure", name: "Cloud and infrastructure", h1: "Cloud and infrastructure partner programs",
    intro: "Cloud and infrastructure providers sell through resellers, managed service providers and consultancies, and list partners in marketplaces. This page lists the programs in the Partner2B directory, with the types, tiers and commission each provider publishes.",
    who: "resellers, MSPs, consultancies, system integrators and technology partners" },
  { slug: "customer-service-and-contact-center", kind: "category", value: "Customer service and contact center", name: "Customer service and contact center", h1: "Customer service and contact center partner programs",
    intro: "Customer service and contact center vendors rely on implementation partners, resellers and technology partners to reach customers. This page lists the programs in the Partner2B directory, with what each vendor publishes about types, tiers and commission.",
    who: "implementation partners, resellers, agencies and technology partners" },
  { slug: "ai-integrators-and-consultancies", kind: "category", value: "AI integrators and consultancies", name: "AI integrators and consultancies", h1: "AI integrators and consultancies",
    intro: "Companies that need help putting AI to work look for integrators and consultancies. Most of these firms do not publish partner program terms, because they agree them with each partner. This page lists them in the Partner2B directory, and the listings that carry terms on request tell you to get in touch with the company directly.",
    who: "companies looking for an AI integrator, and vendors looking for delivery partners" },
  { slug: "reseller-programs", kind: "type", value: "Reseller", name: "Reseller", h1: "Reseller partner programs",
    intro: "A reseller program lets a partner sell a vendor's product and keep a margin or discount. Many also offer deal registration, which protects the partner's opportunity, and training or certification. This page lists the reseller programs in the Partner2B directory, with what each vendor publishes.",
    who: "resellers, value added resellers and distributors" },
  { slug: "referral-programs", kind: "type", value: "Referral", name: "Referral", h1: "Referral and affiliate partner programs",
    intro: "A referral or affiliate program pays a partner for introducing customers, without the partner selling or supporting the product. It is the program type that most often publishes a commission. This page lists the referral programs in the Partner2B directory, with the commission each vendor states.",
    who: "agencies, consultants, creators and any business with an audience of buyers" },
  { slug: "technology-partner-programs", kind: "type", value: "Technology", name: "Technology", h1: "Technology partner programs",
    intro: "A technology partner program is for software companies that integrate with a vendor's product, list in its marketplace or build on its platform. Commission is rarely the point. Co-marketing, co-selling and a marketplace listing usually are. This page lists the technology programs in the Partner2B directory.",
    who: "software vendors, ISVs and integration builders" },
  { slug: "consulting-and-implementation-partner-programs", kind: "type", value: "Consulting and implementation", name: "Consulting and implementation", h1: "Consulting and implementation partner programs",
    intro: "A consulting and implementation program is for consultancies, agencies and system integrators that implement, customise or support a vendor's product for customers. Benefits are usually training, certification, leads and a place in the vendor's partner directory. This page lists the consulting and implementation programs in the Partner2B directory.",
    who: "consultancies, agencies, implementation firms and system integrators" },
  { slug: "msp-partner-programs", kind: "type", value: "MSP", name: "MSP", h1: "MSP partner programs",
    intro: "An MSP program is for managed service providers that deliver a vendor's product as a managed service to their own customers. Programs often include multi-tenant tools, volume pricing and partner support. This page lists the MSP programs in the Partner2B directory.",
    who: "managed service providers and managed security service providers" },
  { slug: "oem-white-label-programs", kind: "type", value: "OEM or white label", name: "OEM or white label", h1: "OEM and white label partner programs",
    intro: "An OEM or white label program lets a partner embed a vendor's technology in its own product or sell it under its own brand. Terms are usually agreed case by case. This page lists the OEM and white label programs in the Partner2B directory.",
    who: "software and hardware companies that want to embed or rebrand a vendor's technology" },
  { slug: "deal-registration-programs", kind: "feature", value: "Deal registration", name: "Deal registration", h1: "Partner programs with deal registration",
    intro: "Deal registration lets a partner tell the vendor about an opportunity so that it is protected from other partners and from the vendor's own sales team. It is the benefit resellers ask about most. This page lists the programs in the Partner2B directory whose official pages mention it.",
    who: "resellers, MSPs and referral partners who bring in their own deals" },
  { slug: "partner-portal-programs", kind: "feature", value: "Partner portal", name: "Partner portal", h1: "Partner programs with a partner portal",
    intro: "A partner portal is where a partner logs in to register deals, get training, download sales material and track results. This page lists the programs in the Partner2B directory whose official pages mention a portal.",
    who: "partners who want one place to manage deals, training and materials" },
];

export const hubBySlug = (s: string) => HUBS.find((h) => h.slug === s);
export const hubForCategory = (c: string) => HUBS.find((h) => h.kind === "category" && h.value === c);
export const hubParam = (h: Hub) => (h.kind === "category" ? `cat=${encodeURIComponent(h.value)}` : h.kind === "type" ? `type=${encodeURIComponent(h.value)}` : `feat=${encodeURIComponent(h.value)}`);

export function inHub(all: Program[], h: Hub): Program[] {
  const list = all.filter((p) => (h.kind === "category" ? p.product_category === h.value : h.kind === "type" ? p.program_types.includes(h.value) : p.feature_tags.includes(h.value)));
  const score = (p: Program) => (p.no_public_program ? -1 : p.tiers.length + (p.commission_models.some((m) => m !== "Not published") ? 2 : 0) + p.feature_tags.length);
  return list.sort((a, b) => score(b) - score(a) || a.company.localeCompare(b.company));
}

const paid = (p: Program) => p.commission_models.some((m) => m !== "Not published");

export function hubFacts(list: Program[], h: Hub) {
  const n = list.length;
  const onRequest = list.filter((p) => p.no_public_program).length;
  const withTerms = list.filter((p) => !p.no_public_program);
  const m = withTerms.length;
  const c = {
    paid: withTerms.filter(paid).length,
    referral: withTerms.filter((p) => p.commission_models.includes("Referral fee")).length,
    resale: withTerms.filter((p) => p.commission_models.includes("Discount on resale")).length,
    tiers: withTerms.filter((p) => p.tiers.length > 0).length,
    deal: withTerms.filter((p) => p.feature_tags.includes("Deal registration")).length,
    portal: withTerms.filter((p) => p.feature_tags.includes("Partner portal")).length,
    training: withTerms.filter((p) => p.feature_tags.includes("Training")).length,
  };
  const types: Record<string, number> = {};
  list.forEach((p) => p.program_types.forEach((t) => (types[t] = (types[t] ?? 0) + 1)));
  const topTypes = Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const lines: string[] = [];
  if (m > 0) {
    lines.push(`${c.paid} of ${m} programs with published terms state a commission model.`);
    if (h.kind !== "type" || h.value !== "Referral") lines.push(`${c.referral} publish a referral fee and ${c.resale} a discount on resale.`);
    lines.push(`${c.tiers} of ${m} publish partner tiers.`);
    if (h.value !== "Deal registration") lines.push(`${c.deal} mention deal registration and ${c.portal} a partner portal.`);
    if (topTypes.length && h.kind !== "type") lines.push(`The most common program types are ${topTypes.map(([t, k]) => `${t.toLowerCase()} (${k})`).join(", ")}.`);
  }
  if (onRequest > 0) lines.push(`${onRequest} of ${n} listings are companies that do not publish program terms. Their pages show terms on request and a contact link.`);
  return { n, m, onRequest, c, topTypes, lines };
}

export function hubFaqs(list: Program[], h: Hub) {
  const f = hubFacts(list, h);
  const names = list.filter((p) => !p.no_public_program).slice(0, 5).map((p) => p.company).join(", ");
  const lower = h.name === "OEM or white label" ? h.name : h.name.charAt(0).toLowerCase() + h.name.slice(1);
  const out = [
    { q: `What are ${h.kind === "feature" ? "partner programs with " + lower : lower + " partner programs"}?`, a: `${h.intro.split(". ").slice(0, 2).join(". ").replace(/\.$/, "")}. Partner2B lists ${f.n} in this group, and every listing links to the company's own page.` },
    { q: `Which companies are listed?`, a: f.n ? `Partner2B lists ${f.n}${names ? `, including ${names}` : ""}. Each listing links to the official page.` : `None are listed yet.` },
  ];
  if (f.m > 0) out.push({ q: `Do these programs pay partners?`, a: `${f.c.paid} of ${f.m} programs with published terms state a commission model, ${f.c.referral} a referral fee and ${f.c.resale} a discount on resale. Many do not publish rates, so check each official page for current terms.` });
  if (f.m > 0 && h.value !== "Deal registration") out.push({ q: `Do they offer deal registration?`, a: `${f.c.deal} of ${f.m} programs with published terms mention deal registration on their official pages.` });
  out.push({ q: `Who can join?`, a: `These programs are aimed at ${h.who}. Requirements and tiers vary, and each listing shows what the company publishes.` });
  out.push({ q: `How does Partner2B choose what to list?`, a: `The information comes from each company's public page, and every listing links to it. Companies that do not publish program terms are marked terms on request.` });
  return out;
}

// Points a directory filter link at its hub page when one exists.
export function hubHref(href: string): string {
  const q = href.split("?")[1];
  if (!q) return href;
  const sp = new URLSearchParams(q);
  const type = sp.get("type"), feat = sp.get("feat"), cat = sp.get("cat");
  const h = HUBS.find((x) => (type && x.kind === "type" && x.value === type) || (feat && x.kind === "feature" && x.value === feat) || (cat && x.kind === "category" && x.value === cat));
  return h && [...sp.keys()].length === 1 ? `/partner-programs/${h.slug}` : href;
}
