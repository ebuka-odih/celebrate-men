import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { clearAttempts, hashPassword, logActivity, revokeUserSessions, sha } from "@/lib/server/auth";
import { sendPasswordReset } from "@/lib/server/email";
import { revokeAllTokens } from "@/lib/server/tokens";
import { siteUrl } from "@/lib/site";

const LINK_MINUTES = 60;

/** Emails a reset link if the address belongs to an active team member. Never reveals which. */
export async function startPasswordReset(email: string) {
  const db = await getDb();
  const [u] = await db
    .select({ id: schema.users.id, email: schema.users.email })
    .from(schema.users)
    .where(and(eq(schema.users.email, email), eq(schema.users.active, true)))
    .limit(1);
  if (!u) return;
  const token = randomBytes(32).toString("base64url");
  // Only the newest link works.
  await db.delete(schema.passwordResets).where(eq(schema.passwordResets.userId, u.id));
  await db.insert(schema.passwordResets).values({ id: sha(token), userId: u.id, expiresAt: new Date(Date.now() + LINK_MINUTES * 60e3) });
  await sendPasswordReset(u.email, `${siteUrl()}/reset?token=${token}`);
}

/** Uses up the link and sets the password. Returns false if the link is wrong, used or expired. */
export async function finishPasswordReset(token: string, password: string) {
  const passwordHash = await hashPassword(password);
  const db = await getDb();
  const [r] = await db
    .delete(schema.passwordResets)
    .where(and(eq(schema.passwordResets.id, sha(token)), gt(schema.passwordResets.expiresAt, new Date())))
    .returning({ userId: schema.passwordResets.userId });
  if (!r) return false;
  const [u] = await db
    .update(schema.users)
    .set({ passwordHash, mustChangePassword: false })
    .where(and(eq(schema.users.id, r.userId), eq(schema.users.active, true)))
    .returning({ email: schema.users.email });
  if (!u) return false;
  // Whoever had access before is out: every device and every Claude connection.
  await revokeUserSessions(r.userId);
  await revokeAllTokens(r.userId);
  await clearAttempts(`login:${u.email}`);
  await logActivity(r.userId, "Reset their password by email");
  return true;
}
