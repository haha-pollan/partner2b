// One small, capped model call for the chat. JSON only, short output, short timeout.
const key = () => (process.env.OPENAI_API_KEY || "").trim();
export const CHAT_MODEL = process.env.CHAT_MODEL || process.env.ENRICH_MODEL || "gpt-4.1-mini";
export const chatLlmReady = () => !!key();

export async function chatJson<T>(system: string, user: string, maxTokens: number): Promise<T | null> {
  if (!key()) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25_000);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST", signal: ctl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key()}` },
      body: JSON.stringify({ model: CHAT_MODEL, temperature: 0.2, max_tokens: maxTokens, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
    });
    if (!res.ok) return null;
    const j = await res.json();
    return JSON.parse(j.choices?.[0]?.message?.content ?? "null") as T;
  } catch { return null; } finally { clearTimeout(timer); }
}
