"use client";
import Link from "next/link";
import Script from "next/script";
import { useEffect, useState } from "react";

/*
  Cookie consent + Google Analytics 4.
  - Nothing from Google loads until the visitor presses "Accept".
  - The choice is kept in localStorage; "Cookie settings" in the footer asks again.
  - No NEXT_PUBLIC_GA_ID → no banner and no analytics (the site sets no other cookies for visitors).
*/

const KEY = "cm_consent"; // "granted" | "denied"
const REOPEN = "cm:cookie-settings";

type Choice = "granted" | "denied" | null;

export function Consent({ gaId }: { gaId?: string }) {
  const [choice, setChoice] = useState<Choice>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    setChoice(saved === "granted" || saved === "denied" ? saved : null);
    setReady(true);
    const reopen = () => setChoice(null);
    window.addEventListener(REOPEN, reopen);
    return () => window.removeEventListener(REOPEN, reopen);
  }, []);

  if (!gaId || !ready) return null;

  const decide = (c: "granted" | "denied") => {
    const before = localStorage.getItem(KEY);
    localStorage.setItem(KEY, c);
    if (c === "denied" && before === "granted") {
      // Remove the Analytics cookies from the earlier "Accept", then reload so the script is gone too.
      for (const name of document.cookie.split(";").map((p) => p.split("=")[0].trim())) {
        if (name === "_ga" || name.startsWith("_ga_")) {
          document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname.replace(/^www\./, "")}`;
          document.cookie = `${name}=; Max-Age=0; path=/`;
        }
      }
      location.reload();
      return;
    }
    setChoice(c);
  };

  return (
    <>
      {choice === "granted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)},{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {choice === null && (
        <div className="consent" role="dialog" aria-label="Cookies" aria-live="polite">
          <p>
            We&apos;d like to use Google Analytics cookies to see which pages and Reels people find useful. Nothing is
            set unless you say yes. <Link href="/privacy#cookies">Read more</Link>
          </p>
          <div className="consent-btns">
            <button type="button" className="btn ghost" onClick={() => decide("denied")}>No thanks</button>
            <button type="button" className="btn" onClick={() => decide("granted")}>Accept</button>
          </div>
        </div>
      )}
    </>
  );
}

/** Footer link that brings the banner back. Hidden when analytics is off. */
export function CookieSettingsButton() {
  if (!process.env.NEXT_PUBLIC_GA_ID) return null;
  return (
    <button type="button" className="linklike" onClick={() => window.dispatchEvent(new Event(REOPEN))}>
      Cookie settings
    </button>
  );
}
