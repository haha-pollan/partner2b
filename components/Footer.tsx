import Link from "next/link";
import { Logo } from "./Logo";
import { AI_CATEGORIES } from "@/lib/ai";
import { NewsletterForm } from "./NewsletterForm";
import { CookieSettingsLink } from "./CookieConsent";

const TYPES = ["Reseller", "Referral", "Technology", "Consulting and implementation", "MSP", "OEM or white label"];

export function Footer() {
  return (
    <footer className="foot">
      <div className="footinner">
        <div className="footleft">
          <Link href="/" aria-label="Partner2B home"><Logo variant="light" /></Link>
          <p style={{ margin: "20px 0 0", fontSize: 15, lineHeight: 1.6, fontWeight: 400, color: "#ECECEE" }}>
            We recruit, enable and market partners for B2B tech companies
          </p>
          <div className="foothead" style={{ marginTop: 34 }}>Newsletter</div>
          <NewsletterForm />
        </div>
        <div className="footlinks" style={{ display: "flex", gap: 64, flexWrap: "wrap" }}>
          <div>
            <div className="foothead">Directory</div>
            <div className="footcol">
              <Link href="/directory">All programs</Link>
              {TYPES.map((t) => (<Link key={t} href={`/directory?type=${encodeURIComponent(t)}`}>{t}</Link>))}
            </div>
          </div>
          <div>
            <div className="foothead">AI programs</div>
            <div className="footcol">
              <Link href="/ai">All AI programs</Link>
              {AI_CATEGORIES.map((c) => (<Link key={c.slug} href={`/ai/${c.slug}`}>{c.name}</Link>))}
            </div>
          </div>
          <div>
            <Link href="/ai-tools" className="foothead" style={{ display: "block" }}>Free tools</Link>
            <div className="footcol">
              <Link href="/program-builder">Program builder</Link>
              <Link href="/partner-pipeline-calculator">Partner pipeline calculator</Link>
              <Link href="/partner-roi-calculator">Partner ROI calculator</Link>
              <Link href="/partner-compensation-calculator">Partner compensation budget calculator</Link>
              <Link href="/partner-program-assessment">Partner program assessment</Link>
            </div>
          </div>
          <div>
            <div className="foothead">Partner2B</div>
            <div className="footcol">
              <Link href="/services">Services</Link>
              <Link href="/playbook">Free playbook</Link>
              <Link href="/post">Blog</Link>
              <Link href="/glossary">Glossary</Link>
              <Link href="/about-us">About</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/submit">Submit a program</Link>
              <Link href="/claim">Update a listing</Link>
            </div>
          </div>
        </div>
      </div>
      <div className="legalbar">
        <span>© 2026 Partner2B</span>
        <span style={{ display: "flex", gap: 22 }}>
          <Link href="/privacy">Privacy</Link>
          <CookieSettingsLink />
          <Link href="/terms">Terms</Link>
        </span>
      </div>
    </footer>
  );
}
