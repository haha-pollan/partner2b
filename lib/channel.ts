// Works out which channel a submission came from. Used on the server when a form is sent.
const AI = /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com|perplexity\.ai|claude\.ai|anthropic\.com|gemini\.google\.com|bard\.google\.com|copilot\.microsoft\.com|you\.com|phind\.com|grok\.com|x\.ai|meta\.ai|poe\.com|mistral\.ai|deepseek\.com|kagi\.com)$/i;
const AI_TAG = /(chatgpt|openai|perplexity|claude|gemini|copilot|grok|deepseek|mistral|poe)/i;
const SEARCH = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.[a-z.]+|ecosia\.org|brave\.com|yandex\.[a-z.]+|baidu\.com|startpage\.com|qwant\.com)$/i;
const SOCIAL = /(^|\.)(linkedin\.com|lnkd\.in|facebook\.com|instagram\.com|x\.com|twitter\.com|t\.co|reddit\.com|youtube\.com|news\.ycombinator\.com|medium\.com|substack\.com|t\.me|telegram\.org|whatsapp\.com|slack\.com|producthunt\.com)$/i;
const BOT_UA: [RegExp, string][] = [
  [/chatgpt-user|gptbot|oai-searchbot|openai/i, "ChatGPT"], [/claude|anthropic/i, "Claude"], [/perplexity/i, "Perplexity"],
  [/grok|xai/i, "Grok"], [/gemini|google-extended|googleother/i, "Gemini"],
  [/headless|puppeteer|playwright|selenium|phantomjs|python-requests|curl\/|axios|node-fetch|go-http|okhttp|scrapy|httpclient|bot\b|crawler|spider/i, "Automated tool"],
];

export function agentFromUA(ua: string | null | undefined): string | null {
  if (!ua) return "No browser details";
  for (const [re, label] of BOT_UA) if (re.test(ua)) return label;
  return null;
}

export type Entry = { path?: string; referrer?: string; utm_source?: string; utm_medium?: string; utm_campaign?: string };

export function hostOf(u: string): string {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u.replace(/^www\./, "").slice(0, 80); }
}

export function channelOf(e: Entry, agent: string | null): string {
  if (agent) return "Automated agent or bot";
  const host = e.referrer ? hostOf(e.referrer) : "";
  const tag = (e.utm_source || "").trim();
  if (!e.path && !host && !tag) return "No visit recorded";
  if ((host && AI.test(host)) || (tag && AI_TAG.test(tag))) return "AI assistant";
  if (host && SEARCH.test(host)) return "Search";
  if (host && SOCIAL.test(host)) return "Social";
  if (tag) return `Campaign: ${tag.slice(0, 40)}`;
  if (host && /(^|\.)partner2b\.com$/i.test(host)) return "Our site";
  if (host) return "Other site";
  return "Direct or unknown link";
}
