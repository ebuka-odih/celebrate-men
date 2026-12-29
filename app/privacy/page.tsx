import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, liveSocials } from "@/lib/content";
import { Mark } from "@/components/site/Icons";
import { Footer } from "@/components/site/Footer";

export const metadata: Metadata = {
  title: "Privacy and cookies · Celebrate Men",
  description: "What Celebrate Men collects, why, and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "29 December 2026";

export default function PrivacyPage() {
  const contact = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  const analytics = !!process.env.NEXT_PUBLIC_GA_ID;
  return (
    <>
      <header className="page-top"><Link className="mark" href="/"><Mark />Celebrate Men</Link></header>
      <main className="prose">
        <h1>Privacy and cookies</h1>
        <p className="updated">Last updated {UPDATED}</p>

        <h2>Who we are</h2>
        <p>
          Celebrate Men publishes short stories and life lessons for men. We are responsible for the personal data
          described on this page. To ask about it, or to have yours removed, write to {contact}.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li><b>Your email address</b>, if you sign up for the weekly letter. We use it only to send the letter.</li>
          <li><b>Basic technical data</b> (IP address, browser) in our hosting logs, kept for security and to stop abuse of the forms on this site.</li>
          <li><b>Your answer to the shop question</b>, if you give one. We only add one to a total, and don&apos;t record who answered.</li>
          {analytics && <li><b>Analytics data</b>, only if you accept cookies: which pages you visit and roughly where from. See &ldquo;Cookies&rdquo; below.</li>}
        </ul>
        <p>We never sell your data and never share your email address with advertisers.</p>

        <h2>Why we are allowed to use it</h2>
        <ul>
          <li>The letter: your <b>consent</b>, given when you sign up. You can withdraw it at any time.</li>
          <li>Security logs: our <b>legitimate interest</b> in keeping the site safe.</li>
          {analytics && <li>Analytics: your <b>consent</b>, given in the cookie banner.</li>}
        </ul>

        <h2>The weekly letter</h2>
        <p>
          Letters are sent through Resend, an email delivery service that processes your address on our behalf. Every
          letter has an unsubscribe link at the bottom. One click and you are off the list; we keep your address
          marked as unsubscribed so you are never emailed again, unless you ask us to delete it entirely.
        </p>

        <h2 id="cookies">Cookies</h2>
        {analytics ? (
          <>
            <p>
              If you press &ldquo;Accept&rdquo; in the cookie banner, we load Google Analytics, which sets cookies named{" "}
              <code>_ga</code> and <code>_ga_…</code> for up to 2 years to count visits. Google processes this data
              for us and may transfer it outside the UK under standard contractual safeguards. If you press &ldquo;No
              thanks&rdquo;, nothing from Google loads.
            </p>
            <p>You can change your mind at any time with &ldquo;Cookie settings&rdquo; at the bottom of every page.</p>
          </>
        ) : (
          <p>The public website does not set cookies for visitors.</p>
        )}
        <p>
          If you sign up for the letter, close the pop-up that offers it, or answer the shop question, your browser remembers that so we don&apos;t
          ask again. That note stays on your device and isn&apos;t used for tracking.
        </p>
        <p>The team dashboard uses one essential cookie to keep staff signed in. It is not used for tracking.</p>

        <h2>Videos and shop links</h2>
        <p>
          YouTube videos on our homepage load from youtube-nocookie.com only when you press play. Until then you only
          see a still image. Once a video plays, YouTube&apos;s own privacy policy applies.
        </p>
        <p>
          Gift shop links take you to Amazon, Walmart and other stores. We may earn a commission when you buy. We count
          clicks on those links, but the store, not us, handles your order and payment.
        </p>

        <h2>How long we keep it</h2>
        <ul>
          <li>Letter subscribers: until you unsubscribe and ask for deletion, or until we stop sending the letter.</li>
          <li>Security logs: up to 90 days.</li>
          {analytics && <li>Analytics: 14 months, then Google deletes it.</li>}
        </ul>

        <h2>Your rights</h2>
        <p>
          You can ask to see, correct or delete the data we hold about you, or object to how we use it. Write to{" "}
          {contact} and we will reply within one month. If you are unhappy with our answer, you can complain to the
          Information Commissioner&apos;s Office at <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer">ico.org.uk</a>.
        </p>

        <h2>Social media</h2>
        <p>
          Links to {liveSocials().map((s) => s.name).join(", ")} take you to those platforms, which have their own
          privacy policies. We only see what those platforms show any account owner, such as follower counts.
        </p>

        <h2>Changes</h2>
        <p>If we change this page, we will update the date at the top.</p>
      </main>
      <Footer />
    </>
  );
}
