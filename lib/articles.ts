import { URL, KEY } from "./programs";

export type Article = {
  slug: string;
  title: string;
  published_at: string;
  description: string | null;
  content_html?: string | null;
};

export async function getArticles(): Promise<Article[]> {
  try {
    const res = await fetch(`${URL}/rest/v1/articles?select=slug,title,published_at,description&published=eq.true&order=published_at.desc&limit=500`, {
      headers: { apikey: KEY },
      next: { revalidate: 604800, tags: ["articles"] },
    });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function getArticle(slug: string): Promise<Article | null> {
  try {
    const res = await fetch(`${URL}/rest/v1/articles?select=*&published=eq.true&slug=eq.${encodeURIComponent(slug)}&limit=1`, {
      headers: { apikey: KEY },
      next: { revalidate: 604800, tags: ["articles"] },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export const dateLabel = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

// A byline like <p class="byline">By Name. Updated 9 December 2026.</p> sets the modified date; otherwise the published date is used
export function modifiedDate(html: string | null | undefined, fallback: string): string {
  const upd = (html ?? "").match(/<p class="byline">[^<]*?Updated (\d{1,2}) ([A-Za-z]+) (\d{4})/i);
  const mi = upd ? MONTHS.indexOf(upd[2].toLowerCase()) : -1;
  return upd && mi >= 0 ? `${upd[3]}-${String(mi + 1).padStart(2, "0")}-${upd[1].padStart(2, "0")}` : fallback;
}

// slug -> modified date for every published article (used by the sitemap)
export async function getArticleDates(): Promise<Record<string, string>> {
  try {
    const res = await fetch(`${URL}/rest/v1/articles?select=slug,published_at,content_html&published=eq.true&limit=500`, {
      headers: { apikey: KEY },
      next: { revalidate: 604800, tags: ["articles"] },
    });
    if (!res.ok) return {};
    const rows: { slug: string; published_at: string; content_html: string | null }[] = await res.json();
    return Object.fromEntries(rows.map((r) => [r.slug, modifiedDate(r.content_html, r.published_at)]));
  } catch {
    return {};
  }
}
