"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Google Analytics 4 is loaded only after the visitor accepts. Declining or ignoring the banner loads nothing from Google.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "G-RDS15V5V0M";
const KEY = "p2b_analytics_consent";
const OPEN_EVENT = "p2b-open-consent";

type Choice = "granted" | "denied" | null;
type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void } & Record<string, unknown>;

function read(): Choice {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch { return null; }
}

function write(v: "granted" | "denied") {
  try { window.localStorage.setItem(KEY, v); } catch { /* storage can be blocked, the choice then lasts for this page only */ }
}

function loadGoogle() {
  const w = window as unknown as GtagWindow;
  if (w.gtag) { w[`ga-disable-${GA_ID}`] = false; return; }
  w.dataLayer = w.dataLayer || [];
  w.gtag = function () { (w.dataLayer as unknown[]).push(arguments); };
  w.gtag("js", new Date());
  w.gtag("config", GA_ID, { send_page_view: false, anonymize_ip: true });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

function stopGoogle() {
  const w = window as unknown as GtagWindow;
  w[`ga-disable-${GA_ID}`] = true;
  const host = window.location.hostname;
  const bare = host.replace(/^www\./, "");
  document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => n === "_ga" || n.startsWith("_ga_")).forEach((n) => {
    for (const d of ["", `; domain=${host}`, `; domain=.${bare}`]) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
  });
}

function Pageview({ on }: { on: boolean }) {
  const pathname = usePathname();
  const params = useSearchParams();
  useEffect(() => {
    if (!on) return;
    const w = window as unknown as GtagWindow;
    if (!w.gtag) return;
    const qs = params?.toString();
    w.gtag("event", "page_view", { page_location: window.location.origin + pathname + (qs ? `?${qs}` : ""), page_title: document.title });
  }, [on, pathname, params]);
  return null;
}

export function CookieConsent() {
  const [choice, setChoice] = useState<Choice>(null);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const c = read();
    setChoice(c);
    setOpen(c === null);
    setReady(true);
    if (c === "granted") loadGoogle();
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  function decide(v: "granted" | "denied") {
    write(v);
    setChoice(v);
    setOpen(false);
    if (v === "granted") loadGoogle(); else stopGoogle();
  }

  return (
    <>
      <Suspense fallback={null}><Pageview on={ready && choice === "granted"} /></Suspense>
      {open && (
        <div role="dialog" aria-label="Cookie choice" style={{ position: "fixed", left: 16, bottom: 16, zIndex: 1000, maxWidth: 520, width: "calc(100vw - 32px)", background: "#fff", color: "#0A0A0B", padding: "22px 24px 24px", boxShadow: "8px 8px 0 #A8FF5C", fontSize: 16, lineHeight: 1.5 }}>
          <p style={{ margin: 0, fontWeight: 400 }}>
            We would like to use Google Analytics to see how the site is used. It sets cookies on your device and shares usage data with Google. We load it only if you accept. See the <Link href="/privacy#cookies" style={{ textDecoration: "underline" }}>privacy page</Link> for details.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: 18, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-p btn-sm" onClick={() => decide("granted")}>Accept</button>
            <button type="button" className="btn btn-o btn-sm" style={{ color: "#0A0A0B", boxShadow: "inset 0 0 0 2px #0A0A0B" }} onClick={() => decide("denied")}>Decline</button>
          </div>
        </div>
      )}
    </>
  );
}

export function CookieSettingsLink() {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} style={{ background: "none", border: 0, padding: 0, font: "inherit", color: "inherit", cursor: "pointer" }}>
      Cookie settings
    </button>
  );
}
