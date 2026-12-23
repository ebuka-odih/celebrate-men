import type { Metadata } from "next";
import Link from "next/link";
import { homeData } from "@/lib/server/public";
import { Mark } from "@/components/site/Icons";
import { Footer } from "@/components/site/Footer";
import { GiftGrid } from "@/components/site/GiftGrid";

export const metadata: Metadata = {
  title: "Gift shop · Celebrate Men",
  description: "Gifts for fathers, brothers and friends, picked by Celebrate Men. Shop on Amazon, Walmart and more.",
  alternates: { canonical: "/shop" },
};
export const revalidate = 300;

export default async function ShopPage() {
  const { products } = await homeData();
  return (
    <>
      <header className="page-top"><Link className="mark" href="/"><Mark />Celebrate Men</Link></header>
      <main className="band">
        <div className="wrap">
          <div className="sec-head">
            <h2>Gifts that say what he won&apos;t</h2>
            <p>Chosen for the men in your life. Each link opens the store, where you buy as normal.</p>
          </div>
          {products.length > 0 ? <GiftGrid products={products} /> : <p className="note">The first gifts are on their way. Check back soon.</p>}
          <p className="note disclose">We may earn a small commission when you buy through these links, at no extra cost to you.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
