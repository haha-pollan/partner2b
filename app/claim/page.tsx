import type { Metadata } from "next";
import { FormPage } from "@/components/FormPage";
import { getPrograms } from "@/lib/programs";

export const revalidate = 604800;
export const metadata: Metadata = {
  title: "Update your listing | Partner2B Directory",
  description: "Found your program in the directory? Send us the correct terms and we will update your listing. It is free.",
  alternates: { canonical: "/claim" },
  robots: { index: false, follow: true },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ listing?: string }> }) {
  const sp = await searchParams;
  const all = await getPrograms();
  const listings = all.map((p) => ({ slug: p.slug, label: p.product_note ? `${p.company} ${p.product_note}` : p.company }));
  return <FormPage kind="claim" listings={listings} defaultListing={sp.listing} />;
}
