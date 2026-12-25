// Page copy for a directory listing, built only from the listing data. Used for the visible summary, the questions and the structured data.
import type { Program } from "./programs";
import { companyDescription } from "./describe";

const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const monthYear = (d: string) => new Date(d).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const T = (p: Program) => (p.terms_public && p.terms ? (p.terms as Record<string, unknown>) : null);
const where = (p: Program) => (p.region === "Global" ? " worldwide" : ` in ${p.region}`);
const typesOf = (p: Program) => (p.program_types.length ? p.program_types : [p.primary_type]).map((t) => t.toLowerCase());
const models = (p: Program) => p.commission_models.filter((m) => m !== "Not published").map((m) => m.toLowerCase());
const tierNames = (p: Program) => p.tiers.map((t) => t.replace(/\s*\(.*$/, "").trim()).filter(Boolean);

// The "About" text is only worth showing when it says something the top of the page does not.
export function aboutIsNew(p: Program): boolean {
  if (!p.company_description) return false;
  const a = norm(p.description), b = norm(companyDescription(p));
  if (!a || !b) return !!b;
  return !(a === b || a.includes(b) || b.includes(a));
}

export function rateText(p: Program): string {
  const t = T(p);
  const c = t?.commission as { text?: string } | undefined;
  const pay = ({ recurring: "recurring", one_time: "one time", limited: "for a limited period" } as Record<string, string>)[String(t?.payment)] ?? "";
  const dur = typeof t?.duration === "string" ? t.duration : "";
  return [c?.text, pay && !/recurring|one.?time|limited/i.test(c?.text ?? "") ? pay : "", dur && !(c?.text ?? "").includes(dur) ? dur : ""].filter(Boolean).join(", ");
}

// A short, factual summary of the program. It is the first thing an answer engine or a visitor reads under the heading.
export function glance(p: Program): string {
  const co = p.company, t = T(p);
  if (p.no_public_program) {
    return `${co} works with ${list(typesOf(p))} partners${where(p)} but does not publish program terms such as tiers or commission. The way to learn more is to contact the company through its official page.`;
  }
  const s: string[] = [`The ${co} partner program is for ${list(typesOf(p))} partners${where(p)}.`];
  const rate = rateText(p), m = models(p);
  if (rate) s.push(`Commission: ${rate}.`);
  else if (m.length) s.push(`Partners are paid through ${list(m)}, and ${co} does not publish exact rates.`);
  else s.push(`${co} does not publish commission rates.`);
  const names = tierNames(p);
  if (names.length >= 2 && names.length <= 4 && names.every((n) => n.length <= 20)) s.push(`There are ${names.length} partner tiers: ${list(names)}.`);
  else if (p.tiers.length) s.push(`The program has ${p.tiers.length} partner tier${p.tiers.length > 1 ? "s" : ""}.`);
  if (t && typeof t.accepting === "string") s.push(`New partners: ${t.accepting.toLowerCase()}.`);
  if (t && typeof t.fees === "string") s.push(`${t.fees}.`);
  s.push(p.verified_at ? `Terms come from the official program page, last checked ${monthYear(p.verified_at)}.` : `Terms come from the official program page.`);
  return s.join(" ");
}

export type Faq = { q: string; a: string };

export function listingFaqs(p: Program): Faq[] {
  const co = p.company, t = T(p), out: Faq[] = [];
  const tiers = tierNames(p);
  if (p.no_public_program) {
    out.push({ q: `Does ${co} have a partner program?`, a: `${co} works with partners but does not publish program terms. Agencies, consultancies and service firms usually agree the terms with each partner, so the way to learn more is to contact ${co} through its official page.` });
    out.push({ q: `Who does ${co} work with as partners?`, a: `${co} works with ${list(typesOf(p))} partners${where(p)}.` });
    return out;
  }
  out.push({ q: `Does ${co} have a partner program?`, a: `Yes. ${co} runs a partner program for ${list(typesOf(p))} partners${where(p)}.${tiers.length ? ` It has ${tiers.length} tier${tiers.length > 1 ? "s" : ""}${tiers.length <= 4 && tiers.every((n) => n.length <= 20) ? `: ${list(tiers)}` : ""}.` : ""} The full terms are on the official program page.` });
  const rate = rateText(p), m = models(p);
  out.push({ q: `How much commission does ${co} pay partners?`, a: rate ? `${rate.charAt(0).toUpperCase()}${rate.slice(1)}. Check the official program page for the current rate.` : m.length ? `${co} pays partners through ${list(m)}, but does not publish exact rates. Check the official program page for current terms.` : `Partner2B has no published commission rate for ${co}. Check the official program page for current terms.` });
  const who = t && Array.isArray(t.who) && t.who.length ? (t.who as string[]).map((x) => x.toLowerCase()) : typesOf(p);
  out.push({ q: `Who can join the ${co} partner program?`, a: `The program is open to ${list(who)}${where(p)}.${t && typeof t.accepting === "string" ? ` Status on the official page: ${t.accepting.toLowerCase()}.` : ""}` });
  if (t && typeof t.payment === "string") {
    const pay = ({ recurring: `Yes, the commission is recurring.`, one_time: `No, the commission is paid once per customer.`, limited: `It is paid for a limited period.` } as Record<string, string>)[t.payment];
    if (pay) out.push({ q: `Is the ${co} partner commission recurring?`, a: `${pay}${typeof t.duration === "string" ? ` Duration: ${t.duration}.` : ""}` });
  }
  const perks = [t?.marketing_support === true && "marketing support", t?.deal_registration === true && "deal registration", t?.mdf === true && "market development funds (MDF)"].filter(Boolean) as string[];
  if (perks.length) out.push({ q: `What support does ${co} offer partners?`, a: `The official page mentions ${list(perks)}.` });
  out.push({ q: `How do I join the ${co} partner program?`, a: `Apply on the official ${co} partner program page, which this listing links to. Partner2B shows the terms as published there and the month we last checked them.` });
  return out.slice(0, 6);
}
