import Link from "next/link";
import { getArticles } from "@/lib/articles";

export async function GuideLinks({ slugs, accent = "#0A0A0B", mt = 52 }: { slugs: string[]; accent?: string; mt?: number }) {
  const all = await getArticles().catch(() => []);
  const items = slugs.map((s) => all.find((a) => a.slug === s)).filter(Boolean) as typeof all;
  if (!items.length) return null;
  return (
    <>
      <h2 style={{ margin: `${mt}px 0 0`, fontWeight: 400, fontSize: 24, letterSpacing: 0, color: accent }}>Read the guide</h2>
      <div style={{ marginTop: 16 }}>
        {items.map((a) => (
          <Link key={a.slug} href={`/post/${a.slug}`} style={{ display: "block", borderTop: "2px solid #ECECEE", padding: "16px 0", fontSize: 18, lineHeight: 1.4 }}>{a.title}</Link>
        ))}
      </div>
    </>
  );
}
