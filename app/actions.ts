"use server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { SHOP_IDEAS } from "@/lib/content";
import { clientIp, normEmail, overLimit } from "@/lib/server/auth";
import { attempt, str, type FormState } from "@/lib/server/form";

/** Public: the weekly letter sign-up on the website. */
export async function subscribe(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    // Honeypot: real people never fill this hidden field.
    if (str(fd, "company")) return { ok: true, message: "You're on the list. The first letter arrives on Sunday." };
    const parsed = z.email().safeParse(normEmail(str(fd, "email")));
    if (!parsed.success) return { error: "Enter an email address like name@example.com." };
    const email = parsed.data;
    if (await overLimit([`sub-ip:${await clientIp()}`], 10, 60)) {
      return { error: "Too many sign-ups from this connection. Try again later." };
    }
    const db = await getDb();
    const [existing] = await db.select().from(schema.subscribers).where(eq(schema.subscribers.email, email)).limit(1);
    if (existing) {
      if (existing.status !== "active") {
        await db.update(schema.subscribers).set({ status: "active" }).where(eq(schema.subscribers.id, existing.id));
      }
    } else {
      await db.insert(schema.subscribers).values({ email, source: str(fd, "source") === "popup" ? "popup" : "website" });
    }
    // Same reply either way, so the form can't be used to check who is subscribed.
    return { ok: true, message: "You're on the list. The first letter arrives on Sunday." };
  });
}

/** Public: "Which would you buy for him?" on the shop page. Adds one to that idea's total. */
export async function pickShopIdea(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const idea = SHOP_IDEAS.find((i) => i.id === str(fd, "idea"));
    if (!idea) return { error: "Choose one of the options." };
    if (await overLimit([`idea-ip:${await clientIp()}`], 10, 60)) {
      return { error: "Too many answers from this connection. Try again later." };
    }
    const db = await getDb();
    await db
      .insert(schema.shopVotes)
      .values({ idea: idea.id, votes: 1 })
      .onConflictDoUpdate({ target: schema.shopVotes.idea, set: { votes: sql`${schema.shopVotes.votes} + 1` } });
    return { ok: true, message: "Thank you. That helps us choose what to make first." };
  });
}
