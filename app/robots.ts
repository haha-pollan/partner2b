import type { MetadataRoute } from "next";

// Allowlist: search engines, AI search and assistant bots, and link preview bots may read the site.
// Every other crawler is asked to stay out. (robots.txt is a request; the Vercel Firewall enforces it.)
const ALLOWED_BOTS = [
  // Search engines
  "Googlebot",
  "Google-InspectionTool",
  "Google-Extended",
  "Bingbot",
  "DuckDuckBot",
  "Applebot",
  "Applebot-Extended",
  // AI search and assistants
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  // Link previews (LinkedIn, Slack, X, Facebook, WhatsApp)
  "LinkedInBot",
  "Slackbot",
  "Twitterbot",
  "facebookexternalhit",
  "WhatsApp",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: ALLOWED_BOTS, allow: "/", disallow: "/admin" },
      { userAgent: "*", disallow: "/" },
    ],
    sitemap: "https://partner2b.com/sitemap.xml",
  };
}
