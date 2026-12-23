/** Pulls the 11-character video id out of any normal YouTube link (watch, youtu.be, shorts, embed, live). */
export function youtubeId(input: string): { id: string; isShort: boolean } | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return { id: s, isShort: false };
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1, 12);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/)?.[1] ?? null;
  }
  return id && /^[\w-]{11}$/.test(id) ? { id, isShort: u.pathname.startsWith("/shorts/") } : null;
}

/** Which shop a product link goes to, for the button label. */
export function retailer(url: string | null | undefined) {
  if (!url) return null;
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { return null; }
  if (/(^|\.)amazon\.[a-z.]+$/.test(host) || host === "amzn.to" || host === "a.co") return "Amazon";
  if (/(^|\.)walmart\.[a-z.]+$/.test(host)) return "Walmart";
  if (/(^|\.)etsy\.com$/.test(host)) return "Etsy";
  if (/(^|\.)target\.com$/.test(host)) return "Target";
  return host.split(".").slice(-2, -1)[0]?.replace(/^\w/, (c) => c.toUpperCase()) ?? null;
}
