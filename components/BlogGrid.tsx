"use client";
import Link from "next/link";
import { useState } from "react";
import { Cover } from "@/components/Cover";
import { buildCover } from "@/lib/pixelCover";

export type BlogItem = { slug: string; title: string; date: string; description: string | null; i: number };

function Card({ a, featured }: { a: BlogItem; featured?: boolean }) {
  const ac = buildCover(a.slug, a.title, a.i).accent;
  return (
    <Link href={`/post/${a.slug}`} className={"pcard" + (featured ? " pfeat" : "")} style={{ ["--ac" as string]: ac }}>
      <div className="pin">
        <Cover slug={a.slug} title={a.title} i={a.i} card />
        <div className="pbody">
          <div className="pdate">{a.date}</div>
          {featured ? <h2 className="pfeath">{a.title}</h2> : <h2 className="cardtitle">{a.title}</h2>}
          {featured && a.description ? <p className="pdesc">{a.description}</p> : null}
        </div>
      </div>
    </Link>
  );
}

export function BlogGrid({ items }: { items: BlogItem[] }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const shown = query ? items.filter((a) => a.title.toLowerCase().includes(query)) : items;
  const [first, ...rest] = shown;
  const showFeat = !query && first;
  return (
    <>
      <div className="psearch">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${items.length} articles`} aria-label="Search articles" />
      </div>
      {showFeat ? <Card a={first} featured /> : null}
      <div className="pgrid">
        {(showFeat ? rest : shown).map((a) => <Card key={a.slug} a={a} />)}
      </div>
      {shown.length === 0 ? <p className="pnone">No articles match "{q}".</p> : null}
    </>
  );
}
