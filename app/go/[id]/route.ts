import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";

// Shop links go through here so the dashboard can count clicks, then on to Amazon, Walmart, etc.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const home = new URL("/#store", req.url);
  if (!z.uuid().safeParse(id).success) return Response.redirect(home, 302);
  const db = await getDb();
  const [p] = await db
    .update(schema.products)
    .set({ clicks: sql`${schema.products.clicks} + 1` })
    .where(and(eq(schema.products.id, id), eq(schema.products.status, "live")))
    .returning({ url: schema.products.url });
  if (!p?.url || !/^https?:\/\//.test(p.url)) return Response.redirect(home, 302);
  return new Response(null, { status: 302, headers: { Location: p.url, "X-Robots-Tag": "noindex", "Cache-Control": "no-store" } });
}
