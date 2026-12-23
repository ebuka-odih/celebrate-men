"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";
import {
  hashPassword, logActivity, PASSWORD_MIN, requireActionUser, revokeUserSessions, verifyPassword,
} from "@/lib/server/auth";
import { createToken, revokeToken } from "@/lib/server/tokens";
import { siteUrl } from "@/lib/site";
import { attempt, str, type FormState } from "@/lib/server/form";

const connectCommand = (token: string) =>
  `claude mcp add --scope user --transport http celebrate-men ${siteUrl()}/api/mcp --header "Authorization: Bearer ${token}"`;

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("viewer");
    const current = String(fd.get("current") ?? "");
    const next = z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`).parse(String(fd.get("next") ?? ""));
    if (next !== String(fd.get("confirm") ?? "")) return { error: "The new passwords don't match." };
    if (next === current) return { error: "Choose a password you haven't used here before." };
    const db = await getDb();
    const [u] = await db.select().from(schema.users).where(eq(schema.users.id, me.id)).limit(1);
    if (!u || !(await verifyPassword(current, u.passwordHash))) return { error: "Your current password is wrong." };
    await db.update(schema.users).set({ passwordHash: await hashPassword(next), mustChangePassword: false }).where(eq(schema.users.id, me.id));
    await revokeUserSessions(me.id, true);
    await logActivity(me.id, "Changed their password");
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Password changed. Any other devices have been signed out." };
  });
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("viewer");
    const name = z.string().min(2, "Enter your name.").parse(str(fd, "name"));
    const db = await getDb();
    await db.update(schema.users).set({ name }).where(eq(schema.users.id, me.id));
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Saved." };
  });
}

export async function connectClaude(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("viewer");
    const token = await createToken(me, { name: str(fd, "name"), scope: str(fd, "scope") });
    revalidatePath("/admin/account");
    return { ok: true, message: "Connected. Run this in your terminal now. It contains your private token and won't be shown again.", secret: connectCommand(token) };
  });
}

export async function disconnectClaude(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("viewer");
    await revokeToken(me.id, str(fd, "id"));
    revalidatePath("/admin/account");
    return { ok: true };
  });
}
