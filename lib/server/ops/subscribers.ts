import "server-only";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { SUBSCRIBER_STATUSES } from "@/db/schema";
import { logChange, requireRole, type Actor } from "@/lib/server/auth";
import { checkId, gone } from "./common";

export async function setSubscriberStatus(me: Actor, id: string, status: (typeof SUBSCRIBER_STATUSES)[number]) {
  requireRole(me, "owner");
  const db = await getDb();
  const [row] = await db
    .update(schema.subscribers)
    .set({ status })
    .where(eq(schema.subscribers.id, checkId(id, "subscriber")))
    .returning({ email: schema.subscribers.email });
  if (!row) throw gone("subscriber");
  await logChange(me, status === "active" ? "Resubscribed someone" : "Unsubscribed someone", row.email);
  revalidatePath("/admin/subscribers");
  return row;
}
