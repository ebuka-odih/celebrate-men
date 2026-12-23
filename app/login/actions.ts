"use server";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import {
  burnTime, clearAttempts, clientIp, createSession, destroySession, hashPassword, logActivity,
  normEmail, overLimit, PASSWORD_MIN, verifyPassword,
} from "@/lib/server/auth";
import { attempt, str, type FormState } from "@/lib/server/form";

const WRONG = "That email and password don't match. Check them and try again.";

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = normEmail(str(fd, "email"));
  const password = String(fd.get("password") ?? "");
  const res = await attempt(async () => {
    if (!email || !password) return { error: "Enter your email and password." };
    const ip = await clientIp();
    if (await overLimit([`login:${email}`, `login-ip:${ip}`], 8, 15)) {
      return { error: "Too many attempts. Wait 15 minutes, then try again." };
    }
    const db = await getDb();
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    if (!user) {
      await burnTime(password);
      return { error: WRONG };
    }
    if (!(await verifyPassword(password, user.passwordHash))) return { error: WRONG };
    if (!user.active) return { error: "This account is switched off. Ask the owner to turn it back on." };
    await clearAttempts(`login:${email}`);
    await createSession(user.id);
    await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));
    await logActivity(user.id, "Signed in");
    return { ok: true };
  });
  if (res.ok) redirect("/admin");
  return { ...res, fields: { email } };
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

const setupSchema = z.object({
  name: z.string().min(2, "Enter your name."),
  email: z.email("Enter a valid email address."),
  password: z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters for the password.`),
});

/** First-run only: creates the owner account. Locked once any user exists. */
export async function setupOwner(_: FormState, fd: FormData): Promise<FormState> {
  const res = await attempt(async () => {
    const needed = process.env.SETUP_TOKEN;
    if (process.env.NODE_ENV === "production" && !needed) {
      return { error: "Set SETUP_TOKEN in the project's environment variables first, then reload this page." };
    }
    if (needed && str(fd, "token") !== needed) return { error: "That setup code is wrong." };
    const input = setupSchema.parse({ name: str(fd, "name"), email: normEmail(str(fd, "email")), password: String(fd.get("password") ?? "") });
    const db = await getDb();
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.users);
    if (n > 0) return { error: "Setup is already done. Sign in instead." };
    const [owner] = await db
      .insert(schema.users)
      .values({ name: input.name, email: input.email, role: "owner", passwordHash: await hashPassword(input.password), lastLoginAt: new Date() })
      .returning({ id: schema.users.id });
    await createSession(owner.id);
    await logActivity(owner.id, "Created the owner account");
    return { ok: true };
  });
  if (res.ok) redirect("/admin");
  return { ...res, fields: { name: str(fd, "name"), email: str(fd, "email") } };
}
