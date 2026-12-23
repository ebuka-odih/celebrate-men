"use server";
import { revalidatePath } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { ROLES } from "@/db/schema";
import {
  AuthError, hashPassword, logActivity, normEmail, requireActionUser, revokeUserSessions, tempPassword,
} from "@/lib/server/auth";
import { revokeAllTokens } from "@/lib/server/tokens";
import { attempt, str, type FormState } from "@/lib/server/form";

const memberSchema = z.object({
  name: z.string().min(2, "Enter the person's name."),
  email: z.email("Enter a valid email address."),
  role: z.enum(ROLES, "Choose a role."),
});

async function ownersLeft(excludingId: string) {
  const db = await getDb();
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.users)
    .where(and(eq(schema.users.role, "owner"), eq(schema.users.active, true), ne(schema.users.id, excludingId)));
  return n;
}

export async function addMember(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("owner");
    const input = memberSchema.parse({ name: str(fd, "name"), email: normEmail(str(fd, "email")), role: str(fd, "role") });
    const db = await getDb();
    const [exists] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, input.email)).limit(1);
    if (exists) return { error: "Someone on the team already uses that email." };
    const pw = tempPassword();
    await db.insert(schema.users).values({ ...input, passwordHash: await hashPassword(pw), mustChangePassword: true });
    await logActivity(me.id, "Added a team member", `${input.name} (${input.role})`);
    revalidatePath("/admin/team");
    return {
      ok: true,
      message: `${input.name} can now sign in with ${input.email} and this temporary password. Share it privately; they'll be asked to change it.`,
      secret: pw,
    };
  });
}

export async function changeRole(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("owner");
    const id = str(fd, "id");
    const role = z.enum(ROLES).parse(str(fd, "role"));
    if (role !== "owner" && (await ownersLeft(id)) === 0) {
      throw new AuthError("The team needs at least one owner. Make someone else an owner first.");
    }
    const db = await getDb();
    const [u] = await db.update(schema.users).set({ role }).where(eq(schema.users.id, id)).returning({ name: schema.users.name });
    await logActivity(me.id, "Changed a role", `${u?.name} → ${role}`);
    revalidatePath("/admin/team");
    return { ok: true, message: `${u?.name} is now ${role === "owner" ? "an owner" : `an ${role}`}.` };
  });
}

export async function setActive(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("owner");
    const id = str(fd, "id");
    const active = str(fd, "active") === "true";
    if (id === me.id) throw new AuthError("You can't switch off your own account.");
    if (!active && (await ownersLeft(id)) === 0) throw new AuthError("The team needs at least one active owner.");
    const db = await getDb();
    const [u] = await db.update(schema.users).set({ active }).where(eq(schema.users.id, id)).returning({ name: schema.users.name });
    if (!active) {
      await revokeUserSessions(id);
      await revokeAllTokens(id);
    }
    await logActivity(me.id, active ? "Switched an account on" : "Switched an account off", u?.name);
    revalidatePath("/admin/team");
    return { ok: true, message: active ? `${u?.name} can sign in again.` : `${u?.name} is signed out and can't sign in.` };
  });
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("owner");
    const id = str(fd, "id");
    if (id === me.id) throw new AuthError("Change your own password from My account.");
    const pw = tempPassword();
    const db = await getDb();
    const [u] = await db
      .update(schema.users)
      .set({ passwordHash: await hashPassword(pw), mustChangePassword: true })
      .where(eq(schema.users.id, id))
      .returning({ name: schema.users.name });
    await revokeUserSessions(id);
    await revokeAllTokens(id);
    await logActivity(me.id, "Reset a password", u?.name);
    revalidatePath("/admin/team");
    return { ok: true, message: `New temporary password for ${u?.name}. Share it privately.`, secret: pw };
  });
}
