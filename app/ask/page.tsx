import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { Footer } from "@/components/Footer";
import { AskChat } from "@/components/AskChat";

export const metadata: Metadata = {
  title: "Ask Partner2B | Partner program chat",
  description: "Ask about commission, recurring pay, regions, who can join and marketing support. Answers come only from the programs in the Partner2B directory.",
  alternates: { canonical: "/ask" },
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div style={{ overflow: "hidden" }}>
      <PageHero layout="banner" title="Ask" accent="Partner2B" sub="Find partner programs by asking. Answers come only from the programs in our directory." />
      <section style={{ padding: "clamp(28px,6vw,56px) 0 clamp(48px,9vw,96px)" }}>
        <div className="wrap" style={{ maxWidth: 980 }}><AskChat /></div>
      </section>
      <Footer />
    </div>
  );
}
