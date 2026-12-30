"use server";
import { URL, KEY } from "@/lib/programs";
import { headers } from "next/headers";
import { agentFromUA, channelOf } from "@/lib/channel";
import { TYPES, CATEGORIES, ISSUES, FOUND_US, GOALS, normType, type Kind } from "@/lib/formsConfig";

export type FormState = { ok: boolean; error?: string };

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isUrl = (v: string) => { try { const u = new globalThis.URL(v); return u.protocol === "http:" || u.protocol === "https:"; } catch { return false; } };

export async function sendSubmission(_prev: FormState, f: FormData): Promise<FormState> {
  // Honeypot: real people leave this empty
  if (s(f, "website_confirm")) return { ok: true };
  const kind = s(f, "kind") as Kind;
  if (!["submit", "claim"].includes(kind)) return { ok: false, error: "Something went wrong. Please try again." };

  const row: Record<string, unknown> = { kind };
  let extra: Record<string, unknown> = {};
  const first = s(f, "first_name").slice(0, 100), last = s(f, "last_name").slice(0, 100);
  const fullName = [first, last].filter(Boolean).join(" ");
  if (first || last) Object.assign(row, { first_name: first || null, last_name: last || null, name: fullName });
  const email = s(f, "email");
  const details = s(f, "details");
  const need = (cond: boolean) => cond;

  if (kind === "submit") {
    const company = s(f, "company"), url = s(f, "program_url"), cat = s(f, "product_category");
    const types = f.getAll("program_types").map(String).map(normType).filter((t) => TYPES.includes(t));
    const companyDesc = s(f, "company_description"), foundUs = s(f, "found_us"), goal = s(f, "goal");
    if (!need(!!company && isUrl(url) && types.length > 0 && CATEGORIES.includes(cat) && !!details && !!companyDesc && !!first && !!last && isEmail(email) && FOUND_US.includes(foundUs) && GOALS.includes(goal) && f.get("confirmed") === "on"))
      return { ok: false, error: "Please fill in every field, with a valid link and email, and tick the confirmation." };
    Object.assign(row, { company, program_url: url, product_category: cat, program_types: types, details, company_description: companyDesc, email, confirmed: true });
    // Saved with the tracking fields so a missing column never blocks a submission.
    extra = { found_us: foundUs, goal };
  } else if (kind === "claim") {
    const listing = s(f, "listing");
    if (!need(!!listing && !!first && !!last && isEmail(email) && f.get("confirmed") === "on"))
      return { ok: false, error: "Please fill in the required fields, including your first and last name, with a valid email, and tick the confirmation." };
    Object.assign(row, { listing, email, role: s(f, "role"), details, company_description: s(f, "company_description"), how_it_works: s(f, "how_it_works"), requirements: s(f, "requirements"), confirmed: true });
  } else {
    const listing = s(f, "listing"), issue = s(f, "issue"), src = s(f, "source_url");
    if (!need(!!listing && ISSUES.includes(issue) && !!details && (!src || isUrl(src)) && (!email || isEmail(email))))
      return { ok: false, error: "Please fill in the required fields. Links must start with https:// and the email must be valid." };
    Object.assign(row, { listing, issue, details, source_url: src || null, email: email || null });
  }

  // Where the person came from. No browser details are stored, only a label such as "ChatGPT" or "Automated tool".
  const entry = { path: s(f, "entry_path").slice(0, 200), referrer: s(f, "entry_referrer").slice(0, 120), utm_source: s(f, "entry_utm_source").slice(0, 80), utm_medium: s(f, "entry_utm_medium").slice(0, 80), utm_campaign: s(f, "entry_utm_campaign").slice(0, 80) };
  let agent: string | null = null;
  let country: string | null = null;
  try {
    const h = await headers();
    agent = agentFromUA(h.get("user-agent"));
    // Two letter country code set by the host from the connection. The IP address itself is never stored.
    const c = (h.get("x-vercel-ip-country") || "").trim().toUpperCase();
    country = /^[A-Z]{2}$/.test(c) ? c : null;
  } catch { /* ignore */ }
  const tracking = { channel: channelOf(entry, agent), entry_path: entry.path || null, referrer: entry.referrer || null, utm_source: entry.utm_source || null, utm_medium: entry.utm_medium || null, utm_campaign: entry.utm_campaign || null, agent, visitor_country: country };

  try {
    const send = (body: Record<string, unknown>) => fetch(`${URL}/rest/v1/submissions`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    let res = await send({ ...row, ...tracking, ...extra });
    // If the tracking columns are ever missing, still save the submission itself
    if (!res.ok) res = await send(row);
    if (!res.ok) return { ok: false, error: "We could not save this. Please try again in a moment." };
  } catch {
    return { ok: false, error: "We could not save this. Please try again in a moment." };
  }
  return { ok: true };
}
