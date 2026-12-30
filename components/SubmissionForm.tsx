"use client";
import { useActionState, useEffect, useState } from "react";
import { getEntry } from "@/lib/entry";
import { track } from "@/lib/track";
import Link from "next/link";
import { sendSubmission, type FormState } from "@/app/actions";
import { TYPES, CATEGORIES, ISSUES, FOUND_US, GOALS, type Kind } from "@/lib/formsConfig";

type Opt = { slug: string; label: string };
const init: FormState = { ok: false };

const inputS: React.CSSProperties = { width: "100%", background: "#ECECEE", color: "#0A0A0B", border: 0, borderRadius: 10, padding: "14px 16px", font: "inherit", fontSize: 17 };
const Lbl = ({ t, req }: { t: string; req?: boolean }) => (
  <label style={{ display: "block", fontSize: 15, fontWeight: 400, margin: "22px 0 8px" }}>{t}{req && <span style={{ color: "#A8FF5C" }}> *</span>}</label>
);
const Hint = ({ t }: { t: string }) => <div style={{ marginTop: 8, fontSize: 14, color: "#85868B" }}>{t}</div>;
const NameFields = ({ req }: { req?: boolean }) => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "0 16px" }}>
    <div>
      <Lbl t="First name" req={req} />
      <input name="first_name" required={req} maxLength={100} autoComplete="given-name" style={inputS} />
    </div>
    <div>
      <Lbl t="Last name" req={req} />
      <input name="last_name" required={req} maxLength={100} autoComplete="family-name" style={inputS} />
    </div>
  </div>
);

export function SubmissionForm({ kind, listings, defaultListing }: { kind: Kind; listings: Opt[]; defaultListing?: string }) {
  const [state, action, pending] = useActionState(sendSubmission, init);
  const [entry, setEntry] = useState<Record<string, string | undefined>>({});
  const [pickedTypes, setPickedTypes] = useState<string[]>([]);
  useEffect(() => { setEntry(getEntry()); }, []);
  useEffect(() => { if (state.ok) track("form_sent", { kind }); }, [state.ok, kind]);
  if (state.ok) {
    return (
      <div style={{ padding: "8px 0 24px" }}>
        <div style={{ fontFamily: "'Michroma',sans-serif", fontWeight: 400, fontSize: 25, letterSpacing: 0, color: "#A8FF5C" }}>Thank you. We received it</div>
        <p style={{ marginTop: 14, fontSize: 18, lineHeight: 1.5, color: "#4A4B51" }}>We will review it and get back to you if we need anything else.</p>
        <Link href="/directory" className="btn btn-p" style={{ display: "inline-block", marginTop: 22 }}>Back to the directory</Link>
      </div>
    );
  }
  const listingSelect = (
    <>
      <Lbl t={kind === "claim" ? "Listing to update" : "Listing"} req />
      <select name="listing" required defaultValue={defaultListing ?? ""} style={inputS}>
        <option value="" disabled>Choose a listing</option>
        {listings.map((l) => (<option key={l.slug} value={l.slug}>{l.label}</option>))}
      </select>
    </>
  );
  return (
    <form action={action} noValidate={false}>
      <input type="hidden" name="kind" value={kind} />
      {(["path", "referrer", "utm_source", "utm_medium", "utm_campaign"] as const).map((k) => (<input key={k} type="hidden" name={`entry_${k}`} value={entry[k] ?? ""} />))}
      <div aria-hidden="true" style={{ position: "absolute", left: -9999, height: 0, overflow: "hidden" }}>
        <label>Leave this empty<input name="website_confirm" tabIndex={-1} autoComplete="off" /></label>
      </div>

      {kind === "submit" && (
        <>
          <Lbl t="Company name" req />
          <input name="company" required maxLength={200} placeholder="Company that runs the program" style={inputS} />
          <Lbl t="Official program page" req />
          <input name="program_url" type="url" required maxLength={500} placeholder="https://" style={inputS} />
          <Hint t="Link to the partner page on the company's own website" />
          <Lbl t="Program type" req />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {TYPES.map((t) => (
              <label key={t} style={{ display: "inline-flex", alignItems: "center", gap: 10, background: "#ECECEE", color: "#0A0A0B", border: "1px solid #2A2B2F", borderRadius: 999, padding: "10px 16px", fontSize: 15, fontWeight: 400, cursor: "pointer" }}>
                <input type="checkbox" name="program_types" value={t} required={pickedTypes.length === 0} checked={pickedTypes.includes(t)} onChange={(e) => setPickedTypes((p) => (e.target.checked ? [...p, t] : p.filter((x) => x !== t)))} style={{ width: 18, height: 18, accentColor: "#A8FF5C" }} />{t}
              </label>
            ))}
          </div>
          <Hint t="Pick all that apply" />
          <Lbl t="Product category" req />
          <select name="product_category" required defaultValue="" style={inputS}>
            <option value="" disabled>Choose one</option>
            {CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
          <Lbl t="What the program offers" req />
          <textarea name="details" required maxLength={4000} rows={4} placeholder="A sentence or two is enough" style={{ ...inputS, resize: "vertical" }} />
          <Lbl t="Company description" req />
          <textarea name="company_description" required maxLength={2000} rows={4} placeholder="Two or three sentences on what the company does" style={{ ...inputS, resize: "vertical" }} />
          <NameFields req />
          <Lbl t="Your email" req />
          <input name="email" type="email" required maxLength={320} placeholder="name@company.com" style={inputS} />
          <Hint t="Only used if we need to check a detail" />
          <Lbl t="How did you find us?" req />
          <select name="found_us" required defaultValue="" style={inputS}>
            <option value="" disabled>Choose one</option>
            {FOUND_US.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
          <Lbl t="What do you hope to get from listing?" req />
          <select name="goal" required defaultValue="" style={inputS}>
            <option value="" disabled>Choose one</option>
            {GOALS.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
        </>
      )}

      {kind === "claim" && (
        <>
          {listingSelect}
          <NameFields req />
          <Lbl t="Work email" req />
          <input name="email" type="email" required maxLength={320} placeholder="name@company.com" style={inputS} />
          <Hint t="Use an email on your company's domain so we know the request comes from the company" />
          <Lbl t="Your role" />
          <input name="role" maxLength={200} style={inputS} />
          <Lbl t="What should change on the listing" />
          <textarea name="details" maxLength={4000} rows={4} style={{ ...inputS, resize: "vertical" }} />
          <Lbl t="Company description" />
          <textarea name="company_description" maxLength={2000} rows={4} placeholder="Two or three sentences on what the company does" style={{ ...inputS, resize: "vertical" }} />
          <Lbl t="How the program works" />
          <textarea name="how_it_works" maxLength={2000} rows={4} placeholder="The main steps, one per line" style={{ ...inputS, resize: "vertical" }} />
          <Lbl t="Requirements" />
          <textarea name="requirements" maxLength={2000} rows={3} placeholder="What a partner needs to join" style={{ ...inputS, resize: "vertical" }} />
        </>
      )}

      <label style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 26, fontSize: 16 }}>
          <input type="checkbox" name="confirmed" required style={{ width: 20, height: 20, accentColor: "#A8FF5C" }} />
          {kind === "submit" ? "This link is the official partner page of the company" : "I am authorized to speak for this company"}
        </label>

      {state.error && <div role="alert" style={{ marginTop: 22, color: "#FF9B9B", fontSize: 16, fontWeight: 400 }}>{state.error}</div>}
      <button type="submit" disabled={pending} className="btn btn-p" style={{ marginTop: 28, cursor: "pointer", opacity: pending ? 0.6 : 1 }}>
        {kind === "submit" ? "Submit program" : kind === "claim" ? "Send update" : "Send correction"}
      </button>
      <p style={{ marginTop: 18, fontSize: 14, color: "#85868B", lineHeight: 1.5 }}>
        We use these details only to review your request. See our <Link href="/privacy" style={{ textDecoration: "underline" }}>Privacy policy</Link>.
      </p>
    </form>
  );
}
