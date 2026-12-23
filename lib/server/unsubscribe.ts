import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { checkUnsubscribeToken } from "@/lib/server/email";

/** Marks a subscriber unsubscribed if the signed link is genuine. Returns false for a bad or tampered link. */
export async function unsubscribeBySignedLink(subscriberId: string, token: string) {
  if (!z.uuid().safeParse(subscriberId).success || !checkUnsubscribeToken(subscriberId, token)) return false;
  const db = await getDb();
  await db.update(schema.subscribers).set({ status: "unsubscribed" }).where(eq(schema.subscribers.id, subscriberId));
  return true;
}
