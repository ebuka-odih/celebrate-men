import "server-only";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { CHAPTER_IDS, CONTENT_STATUSES, type ContentStatus } from "@/db/schema";
import { logChange, requireRole, type Actor } from "@/lib/server/auth";
import { OpError } from "@/lib/server/form";
import { isoDay } from "@/lib/format";
import { checkId, gone, webUrl } from "./common";

const itemSchema = z.object({
  title: z.string().trim().min(3, "Give the Reel a working title.").max(140, "Keep the title under 140 characters."),
  chapter: z.enum(CHAPTER_IDS, "Choose a chapter."),
  status: z.enum(CONTENT_STATUSES, "Choose a status."),
  publishOn: z.iso.date("Choose a posting date.").or(z.literal("")),
  ownerId: z.uuid("Choose someone on the team.").or(z.literal("")),
  notes: z.string().max(2000, "Keep the notes under 2,000 characters."),
  instagramUrl: webUrl("Paste the full Instagram link, starting with https://").or(z.literal("")),
});
export type ReelInput = z.input<typeof itemSchema>;

// Reels post at 8am UK time. Store the date at 08:00 UTC; the UI shows dates only.
const toDate = (d: string) => (d ? new Date(`${d}T08:00:00Z`) : null);

async function isOnTeam(userId: string) {
  const db = await getDb();
  const [u] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  return !!u;
}

export async function saveReel(me: Actor, input: ReelInput, id?: string) {
  requireRole(me, "editor");
  const v = itemSchema.parse(input);
  if (v.ownerId && !(await isOnTeam(v.ownerId))) throw new OpError("Choose someone on the team.");
  const values = {
    title: v.title,
    chapter: v.chapter,
    status: v.status,
    publishOn: toDate(v.publishOn),
    ownerId: v.ownerId || null,
    notes: v.notes || null,
    instagramUrl: v.instagramUrl || null,
    updatedAt: new Date(),
  };
  const db = await getDb();
  const [row] = id
    ? await db.update(schema.contentItems).set(values).where(eq(schema.contentItems.id, checkId(id, "Reel"))).returning()
    : await db.insert(schema.contentItems).values(values).returning();
  if (!row) throw gone("Reel");
  await logChange(me, id ? "Updated a Reel" : "Added a Reel", v.title);
  revalidatePath("/admin", "layout");
  return row;
}

/** Changes only the given fields. */
export async function patchReel(me: Actor, id: string, patch: Partial<ReelInput>) {
  requireRole(me, "editor");
  const db = await getDb();
  const [cur] = await db.select().from(schema.contentItems).where(eq(schema.contentItems.id, checkId(id, "Reel"))).limit(1);
  if (!cur) throw gone("Reel");
  return saveReel(
    me,
    {
      title: patch.title ?? cur.title,
      chapter: patch.chapter ?? cur.chapter,
      status: patch.status ?? cur.status,
      publishOn: patch.publishOn ?? isoDay(cur.publishOn),
      ownerId: patch.ownerId ?? cur.ownerId ?? "",
      notes: patch.notes ?? cur.notes ?? "",
      instagramUrl: patch.instagramUrl ?? cur.instagramUrl ?? "",
    },
    id
  );
}

export async function setReelStatus(me: Actor, id: string, status: ContentStatus) {
  requireRole(me, "editor");
  const db = await getDb();
  const [row] = await db
    .update(schema.contentItems)
    .set({ status, updatedAt: new Date() })
    .where(eq(schema.contentItems.id, checkId(id, "Reel")))
    .returning({ title: schema.contentItems.title });
  if (!row) throw gone("Reel");
  await logChange(me, `Moved a Reel to ${status}`, row.title);
  revalidatePath("/admin", "layout");
}

export async function deleteReel(me: Actor, id: string) {
  requireRole(me, "editor");
  const db = await getDb();
  const [row] = await db
    .delete(schema.contentItems)
    .where(eq(schema.contentItems.id, checkId(id, "Reel")))
    .returning({ title: schema.contentItems.title });
  if (!row) throw gone("Reel");
  await logChange(me, "Deleted a Reel", row.title);
  revalidatePath("/admin", "layout");
  return row;
}
