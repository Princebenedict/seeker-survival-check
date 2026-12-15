import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { analyze } from "@/lib/analyze";
import { Result } from "@/components/Result";

export const revalidate = 300;

const load = cache(async (id: string) => {
  try {
    return { a: await analyze(decodeURIComponent(id)), error: null };
  } catch (e) {
    return { a: null, error: (e as Error).message || "Could not load this token." };
  }
});

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const { a } = await load(params.id);
  if (!a) return { title: "Token check" };
  const title = a.percentile !== null ? `${a.name} outlasts ${a.percentile} of 100 tokens` : `${a.name} survival check`;
  const image = { url: `/api/card/${encodeURIComponent(a.id)}?f=og`, width: 1200, height: 630 };
  return {
    title,
    description: "Survival percentile against the top 1,250 tokens on CoinGecko.",
    openGraph: { title, images: [image] },
    twitter: { card: "summary_large_image", title, images: [image.url] },
  };
}

export default async function TokenPage({ params }: { params: { id: string } }) {
  const { a, error } = await load(params.id);
  if (!a) {
    return (
      <main className="shell pad">
        <h1 className="h1s" style={{ marginTop: 40 }}>Could not load this token</h1>
        <p className="blurb">{error}</p>
        <Link href="/" className="btn primary" style={{ marginTop: 24, textDecoration: "none" }}>
          Back to search
        </Link>
      </main>
    );
  }
  return <Result a={a} />;
}
