/** The public address of the site, without a trailing slash. Used for links in emails, the sitemap and canonical URLs. */
export function siteUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3210";
  return raw.replace(/\/+$/, "");
}
