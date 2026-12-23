import { unsubscribeBySignedLink } from "@/lib/server/unsubscribe";

// One-click unsubscribe (RFC 8058): Gmail and Apple Mail POST here from their own "Unsubscribe" button.
export async function POST(req: Request) {
  const q = new URL(req.url).searchParams;
  const ok = await unsubscribeBySignedLink(q.get("s") ?? "", q.get("t") ?? "");
  return new Response(ok ? "Unsubscribed." : "Invalid link.", { status: ok ? 200 : 400 });
}

// A plain visit goes to the page with the confirm button.
export function GET(req: Request) {
  const url = new URL(req.url);
  url.pathname = "/unsubscribe";
  return Response.redirect(url, 303);
}
