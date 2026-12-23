import "server-only";
import { revalidatePath } from "next/cache";
import { and, asc, eq, gt, inArray, isNotNull, lt, lte, or } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { logActivity, logChange, requireRole, type Actor } from "@/lib/server/auth";
import { OpError } from "@/lib/server/form";
import { BATCH_SIZE, EmailNotConfigured, EmailProviderError, sendLetterBatch, sendTestLetter } from "@/lib/server/email";
import { checkId, gone } from "./common";

const letterSchema = z.object({
  subject: z.string().trim().min(3, "Add a subject line.").max(150, "Keep the subject under 150 characters."),
  body: z.string().trim().min(20, "The letter needs a few sentences.").max(20000, "That's too long for one letter."),
});
export type LetterInput = z.input<typeof letterSchema>;

const emailMessage = (e: unknown) => (e instanceof EmailNotConfigured || e instanceof EmailProviderError ? e.message : null);

/** Saving an edit clears any schedule, so only the exact text an owner scheduled can go out by itself. */
export async function saveLetter(me: Actor, input: Partial<LetterInput>, id?: string) {
  requireRole(me, "editor");
  const db = await getDb();
  let unscheduled = false;
  let row: typeof schema.letters.$inferSelect | undefined;
  if (id) {
    const [cur] = await db.select().from(schema.letters).where(eq(schema.letters.id, checkId(id, "letter"))).limit(1);
    if (!cur) throw gone("letter");
    const data = letterSchema.parse({ subject: input.subject ?? cur.subject, body: input.body ?? cur.body });
    unscheduled = !!cur.scheduledFor;
    [row] = await db
      .update(schema.letters)
      .set({ ...data, scheduledFor: null, updatedAt: new Date() })
      .where(and(eq(schema.letters.id, id), eq(schema.letters.status, "draft")))
      .returning();
    if (!row) throw new OpError("This letter has already been sent, so it can't be edited.");
    await logChange(me, unscheduled ? "Edited a letter and cleared its schedule" : "Edited a letter", row.subject);
  } else {
    const data = letterSchema.parse(input);
    [row] = await db.insert(schema.letters).values({ ...data, createdBy: me.id }).returning();
    await logChange(me, "Drafted a letter", data.subject);
  }
  revalidatePath("/admin/letter");
  return { letter: row, unscheduled };
}

/** Test copies only ever go to the person asking. */
export async function sendTest(me: Actor, id: string) {
  requireRole(me, "editor");
  const db = await getDb();
  const [l] = await db.select().from(schema.letters).where(eq(schema.letters.id, checkId(id, "letter"))).limit(1);
  if (!l) throw gone("letter");
  try {
    await sendTestLetter(l.subject, l.body, me.email);
  } catch (e) {
    const m = emailMessage(e);
    if (m) throw new OpError(m);
    throw e;
  }
}

export async function deleteLetter(me: Actor, id: string) {
  requireRole(me, "editor");
  const db = await getDb();
  const [row] = await db
    .delete(schema.letters)
    .where(and(eq(schema.letters.id, checkId(id, "letter")), eq(schema.letters.status, "draft")))
    .returning({ subject: schema.letters.subject });
  if (!row) throw new OpError("Only drafts can be deleted.");
  await logChange(me, "Deleted a draft letter", row.subject);
  revalidatePath("/admin/letter");
  return row;
}

/* ---------- scheduling ---------- */

/** The cron in vercel.json runs at this hour (UTC). Keep the two the same. */
export const SEND_HOUR_UTC = 8;

/** Books a draft for the morning of a day, or clears the booking when `day` is empty. */
export async function scheduleLetter(me: Actor, id: string, day: string) {
  requireRole(me, "owner");
  let at: Date | null = null;
  if (day) {
    z.iso.date("Choose a day.").parse(day);
    at = new Date(`${day}T${String(SEND_HOUR_UTC).padStart(2, "0")}:00:00Z`);
    if (at.getTime() <= Date.now()) throw new OpError("Choose a later day. Today's morning send has already passed.");
  }
  const db = await getDb();
  const [row] = await db
    .update(schema.letters)
    .set({ scheduledFor: at, updatedAt: new Date() })
    .where(and(eq(schema.letters.id, checkId(id, "letter")), eq(schema.letters.status, "draft")))
    .returning({ subject: schema.letters.subject });
  if (!row) throw new OpError("Only drafts can be scheduled.");
  await logChange(me, at ? `Scheduled a letter for ${day}` : "Cancelled a scheduled letter", row.subject);
  revalidatePath("/admin/letter");
}

/* ---------- sending to the list ---------- */

const STALE_MS = 5 * 60e3;

/**
 * Sends a letter to every active subscriber, 100 at a time.
 * Safe to press twice: the status flip to "sending" is a lock, and a failed or interrupted
 * send resumes from the saved cursor with the same idempotency keys.
 */
export async function sendLetter(me: Actor, id: string) {
  requireRole(me, "owner");
  const lock = or(
    inArray(schema.letters.status, ["draft", "failed"]),
    and(eq(schema.letters.status, "sending"), lt(schema.letters.updatedAt, new Date(Date.now() - STALE_MS)))
  );
  const sent = await deliver(checkId(id, "letter"), lock, me.id);
  if (sent === null) throw new OpError("This letter is already sending or has been sent.");
  return sent;
}

/**
 * Sends the drafts whose scheduled time has passed. Called by the daily cron.
 * A letter that fails is left as "Stopped" for an owner to resume. It is never retried
 * automatically: Resend forgets idempotency keys after 24 hours, so a next-day retry could
 * email the same people twice.
 */
export async function sendDueLetters() {
  const db = await getDb();
  const due = and(eq(schema.letters.status, "draft"), isNotNull(schema.letters.scheduledFor), lte(schema.letters.scheduledFor, new Date()));
  const rows = await db.select({ id: schema.letters.id }).from(schema.letters).where(due).orderBy(asc(schema.letters.scheduledFor));
  const result = { sent: 0, failed: 0 };
  for (const { id } of rows) {
    try {
      // `due` is checked again inside the lock, in case someone edited or cancelled it meanwhile.
      if ((await deliver(id, due, null)) !== null) result.sent++;
    } catch (e) {
      console.error("[letters] scheduled send failed", id, e);
      result.failed++;
    }
  }
  return result;
}

/** Takes the lock and sends. Returns the number emailed, or null if the lock wasn't free. */
async function deliver(id: string, lock: ReturnType<typeof and>, actorId: string | null): Promise<number | null> {
  const db = await getDb();
  const [l] = await db
    .update(schema.letters)
    .set({ status: "sending", lastError: null, updatedAt: new Date() })
    .where(and(eq(schema.letters.id, id), lock))
    .returning();
  if (!l) return null;
  if (l.sentCount === 0) await logActivity(actorId, actorId ? "Started sending a letter" : "Scheduled letter started sending", l.subject);

  let cursor = l.cursor;
  let sent = l.sentCount;
  try {
    for (;;) {
      const batch = await db
        .select({ id: schema.subscribers.id, email: schema.subscribers.email })
        .from(schema.subscribers)
        .where(and(eq(schema.subscribers.status, "active"), cursor ? gt(schema.subscribers.id, cursor) : undefined))
        .orderBy(asc(schema.subscribers.id))
        .limit(BATCH_SIZE);
      if (batch.length === 0) break;
      await sendLetterBatch(l.subject, l.body, batch, `letter-${l.id}-after-${cursor ?? "start"}`);
      cursor = batch[batch.length - 1].id;
      sent += batch.length;
      await db.update(schema.letters).set({ cursor, sentCount: sent, updatedAt: new Date() }).where(eq(schema.letters.id, l.id));
    }
  } catch (e) {
    const m = emailMessage(e);
    await db
      .update(schema.letters)
      .set({ status: "failed", lastError: (m ?? "Unexpected error while sending.").slice(0, 300), updatedAt: new Date() })
      .where(eq(schema.letters.id, l.id));
    revalidatePath("/admin/letter");
    if (m) throw new OpError(`${m} ${sent} sent so far. Press "Resume sending" to continue.`);
    throw e;
  }

  await db
    .update(schema.letters)
    .set({ status: "sent", sentAt: new Date(), updatedAt: new Date() })
    .where(eq(schema.letters.id, l.id));
  await logActivity(actorId, "Sent a letter", `${l.subject} (${sent})`);
  revalidatePath("/admin/letter");
  return sent;
}
