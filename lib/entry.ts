"use client";
// Remembers how the visitor first arrived, for the length of the page session only.
// Nothing is written to the visitor's device: it lives in a variable and is lost when the tab reloads.
import type { Entry } from "./channel";

let entry: Entry | null = null;

export function captureEntry() {
  if (entry || typeof window === "undefined") return;
  const p = new URLSearchParams(window.location.search);
  let ref = "";
  try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch { /* ignore */ }
  entry = {
    path: window.location.pathname.slice(0, 200),
    referrer: ref.slice(0, 120),
    utm_source: (p.get("utm_source") || p.get("ref") || "").slice(0, 80),
    utm_medium: (p.get("utm_medium") || "").slice(0, 80),
    utm_campaign: (p.get("utm_campaign") || "").slice(0, 80),
  };
}

export function getEntry(): Entry { return entry ?? {}; }
