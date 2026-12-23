"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { logActivity, requireActionUser } from "@/lib/server/auth";
import { attempt, str, type FormState } from "@/lib/server/form";
import * as ops from "@/lib/server/ops/subscribers";

export async function setSubscriberStatus(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    await ops.setSubscriberStatus(await requireActionUser("owner"), str(fd, "id"), str(fd, "status") === "active" ? "active" : "unsubscribed");
    return { ok: true };
  });
}

export async function deleteSubscriber(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("owner");
    const db = await getDb();
    const [s] = await db
      .delete(schema.subscribers)
      .where(eq(schema.subscribers.id, str(fd, "id")))
      .returning({ email: schema.subscribers.email });
    await logActivity(me.id, "Deleted a subscriber", s?.email);
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Deleted." };
  });
}
