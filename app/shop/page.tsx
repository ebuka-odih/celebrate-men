import type { Metadata } from "next";
import { AFFILIATE_NOTE } from "@/lib/content";
import { homeData } from "@/lib/server/public";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { LeavePopup } from "@/components/site/LeavePopup";
import { GiftGrid } from "@/components/site/GiftGrid";
import { ShopQuestion } from "@/components/site/ShopQuestion";

export const metadata: Metadata = {
  title: "Gift shop · Celebrate Men",
  description: "He did more than anyone said. Tell him with a gift, picked by Celebrate Men. Shop on Amazon, Walmart and more.",
  alternates: { canonical: "/shop" },
};
export const revalidate = 300;

export default async function ShopPage() {
  const { products } = await homeData();
  return (
    <>
      <Nav />
      <main className="band">
        <div className="wrap">
          <div className="sec-head">
            <h2>He did more than anyone said. Tell him.</h2>
            <p>Gifts for the man you want to thank. Each link opens the store, where you buy as normal.</p>
          </div>
          {products.length > 0 ? <GiftGrid products={products} /> : <p className="note">The first gifts are on their way. Check back soon.</p>}
          <p className="note disclose">{AFFILIATE_NOTE}</p>
          <ShopQuestion />
        </div>
      </main>
      <Footer />
      <LeavePopup />
    </>
  );
}
