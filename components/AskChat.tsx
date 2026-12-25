"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { track } from "@/lib/track";

type Card = { slug: string; company: string; category: string; facts: [string, string][]; exact: boolean };
type Msg = { role: "user" | "assistant"; text: string; cards?: Card[] };

const IDEAS = [
  "Which programs pay recurring commission to agencies?",
  "Which AI agent platforms accept new partners?",
  "Programs with strong marketing support for resellers",
  "Who offers MDF or deal registration?",
  "Referral programs that are free to join",
];

export function AskChat() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const [gate, setGate] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const history = (list: Msg[]) => list.map((m) => ({ role: m.role, text: m.text }));
  const scroll = () => setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);

  async function ask(text: string, base: Msg[]) {
    setErr(""); setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: text, history: history(base), website_confirm: trap }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) { setErr(j.error || "Something went wrong. Please try again."); return; }
      if (j.needAccount) { setGate(text); track("chat_signup_shown"); return; }
      const next: Msg[] = [...base, { role: "assistant", text: String(j.answer ?? ""), cards: j.cards }];
      setMsgs(next); if (typeof j.remaining === "number") setLeft(j.remaining);
      if (j.reset) setMsgs([]);
      scroll();
    } catch { setErr("Something went wrong. Please check your connection and try again."); } finally { setBusy(false); }
  }

  function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    track("chat_question");
    const base: Msg[] = [...msgs, { role: "user", text: t }];
    setMsgs(base); setQ(""); setGate(null); scroll();
    void ask(t, msgs);
  }

  async function signup(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr("Please enter a valid email address."); return; }
    if (!consent) { setErr("Please tick the box to create your account."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/chat/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent, website_confirm: trap }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok) { setErr(j.error || "Something went wrong. Please try again."); setBusy(false); return; }
      track("chat_signup_done");
      const pending = gate; setGate(null); setBusy(false);
      if (pending) await ask(pending, msgs.slice(0, -1));
    } catch { setErr("Something went wrong. Please try again."); setBusy(false); }
  }

  return (
    <div className="ask">
      {!msgs.length && !gate ? (
        <div className="ask-ideas">
          <p className="ask-lead">Ask about commission, recurring pay, regions, who can join, marketing support, MDF and more. Answers come only from the programs in our directory.</p>
          <div className="ask-chips">{IDEAS.map((t) => <button key={t} type="button" className="ask-chip" onClick={() => send(t)}>{t}</button>)}</div>
        </div>
      ) : null}

      <div className="ask-thread" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`ask-msg ask-${m.role}`}>
            <p>{m.text}</p>
            {m.cards?.length ? (
              <div className="ask-cards">
                {m.cards.map((c) => (
                  <Link key={c.slug} href={`/directory/${c.slug}`} className="ask-card cut" style={{ "--c": "16px" } as React.CSSProperties}>
                    <b>{c.company}</b>
                    <span className="ask-cat">{c.category}</span>
                    {c.facts.map(([k, v]) => <span key={k} className="ask-fact"><i>{k}</i> {v}</span>)}
                    {!c.exact ? <span className="ask-near">Close match, does not state every detail</span> : null}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        ))}
        {busy && !gate ? <div className="ask-msg ask-assistant"><p className="ask-dots">Looking through the directory</p></div> : null}
        <div ref={end} />
      </div>

      {gate ? (
        <form onSubmit={signup} className="ask-gate cut" style={{ "--c": "22px" } as React.CSSProperties}>
          <h3>Create a free account to keep asking</h3>
          <p>You have used your 2 free questions today. A free account gives you 15 questions a day.</p>
          <input className="field" type="email" placeholder="Work email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
          <label className="ask-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>I agree that Partner2B stores my email and my questions to run this chat. See the <Link href="/privacy" target="_blank">privacy policy</Link>.</span></label>
          {err ? <p className="ask-err">{err}</p> : null}
          <button className="btn btn-p" type="submit" disabled={busy}>{busy ? "Creating..." : "Create account and continue"}</button>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="ask-form">
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
          <input className="field" value={q} onChange={(e) => setQ(e.target.value.slice(0, 300))} placeholder="Ask about partner programs" aria-label="Your question" maxLength={300} />
          <button className="btn btn-p" type="submit" disabled={busy || q.trim().length < 3}>Ask</button>
        </form>
      )}
      {err && !gate ? <p className="ask-err">{err}</p> : null}
      <p className="ask-note">{left !== null ? `${left} question${left === 1 ? "" : "s"} left today. ` : ""}Program details come from each company's official page and can change. Check the listing before you apply.</p>
    </div>
  );
}
