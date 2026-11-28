import { revalidateTag } from "next/cache";

// Refreshes cached directory and article data right after a SQL import or edit.
// Needs REVALIDATE_SECRET in Vercel. Call with: POST /api/revalidate, header Authorization: Bearer <secret>.
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return Response.json({ ok: false, error: "not configured" }, { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ ok: false }, { status: 401 });
  revalidateTag("programs");
  revalidateTag("articles");
  return Response.json({ ok: true });
}
