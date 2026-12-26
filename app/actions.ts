"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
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
