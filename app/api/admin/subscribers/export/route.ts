import { desc } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { can, getCurrentUser, logActivity } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

// Spreadsheet apps run cells starting with = + - @ as formulas; prefix them.
const cell = (v: string | null) => {
  let s = v ?? "";
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET() {
  const user = await getCurrentUser();
  if (!can(user, "owner")) return new Response("Only owners can export subscribers.", { status: 403 });
  const db = await getDb();
  const rows = await db.select().from(schema.subscribers).orderBy(desc(schema.subscribers.createdAt));
  const lines = [
    ["email", "name", "source", "chapter", "status", "joined"].join(","),
    ...rows.map((r) => [r.email, r.name, r.source, r.chapter, r.status, r.createdAt.toISOString()].map(cell).join(",")),
  ];
  await logActivity(user!.id, "Exported subscribers", `${rows.length} rows`);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="celebrate-men-subscribers-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
