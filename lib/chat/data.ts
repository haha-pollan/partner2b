// The programs the chat can answer from. Read once, kept in memory for 30 minutes.
import { URL as SB_URL, KEY, termRows, type Program } from "@/lib/programs";

export type ChatProgram = Pick<Program, "id" | "slug" | "company" | "product_note" | "product_category" | "program_types" | "primary_type" | "commission_models" | "region" | "description" | "terms" | "terms_public" | "verified_at">;
const COLS = "id,slug,company,product_note,product_category,program_types,primary_type,commission_models,region,description,terms,terms_public,verified_at";
let cache: { at: number; rows: ChatProgram[] } | null = null;

export async function chatPrograms(): Promise<ChatProgram[]> {
  if (cache && Date.now() - cache.at < 30 * 60_000) return cache.rows;
  const out: ChatProgram[] = [];
  for (let off = 0; off < 20_000; off += 1000) {
    const res = await fetch(`${SB_URL}/rest/v1/programs?select=${COLS}&published=eq.true&no_public_program=not.is.true&order=id.asc&limit=1000&offset=${off}`, { headers: { apikey: KEY }, cache: "no-store" });
    if (!res.ok) throw new Error(`programs_${res.status}`);
    const rows = (await res.json()) as ChatProgram[];
    out.push(...rows);
    if (rows.length < 1000) break;
  }
  cache = { at: Date.now(), rows: out };
  return out;
}

export const factsOf = (p: ChatProgram): [string, string][] => termRows(p as Program);
