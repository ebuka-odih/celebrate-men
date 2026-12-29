import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Consent } from "@/components/site/Consent";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Celebrate Men",
  description:
    "He did more than anyone said. Tell him. Short, honest stories about good men, for the people who love them.",
  openGraph: {
    title: "Celebrate Men",
    description: "He did more than anyone said. Tell him.",
    type: "website",
    siteName: "Celebrate Men",
  },
  twitter: { card: "summary_large_image" },
  // Google Search Console: the "HTML tag" method. Paste only the content="…" value into GOOGLE_SITE_VERIFICATION.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#2b0d10",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap"
        />
      </head>
      <body>
        {children}
        <Consent gaId={process.env.NEXT_PUBLIC_GA_ID} />
      </body>
    </html>
  );
}
