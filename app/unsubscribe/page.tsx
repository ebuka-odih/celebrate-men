import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/site/Icons";
import { Footer } from "@/components/site/Footer";
import { Confirm } from "./Confirm";

export const metadata: Metadata = { title: "Unsubscribe · Celebrate Men", robots: { index: false } };

// A button, not an automatic unsubscribe on open: mail scanners open links, people press buttons.
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ s?: string; t?: string }> }) {
  const { s = "", t = "" } = await searchParams;
  return (
    <>
      <header className="page-top"><Link className="mark" href="/"><Mark />Celebrate Men</Link></header>
      <main className="prose">
        <h1>Unsubscribe</h1>
        {s && t ? (
          <>
            <p>Stop getting the weekly letter? You can sign up again on the website whenever you like.</p>
            <Confirm s={s} t={t} />
          </>
        ) : (
          <p>Use the unsubscribe link at the bottom of a letter, or reply to any letter and we&apos;ll remove you.</p>
        )}
      </main>
      <Footer />
    </>
  );
}
