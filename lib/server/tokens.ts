import "server-only";
import { randomBytes } from "node:crypto";
import { and, desc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { TOKEN_SCOPES, type TokenScope } from "@/db/schema";
import { AuthError, logActivity, sha, type Actor, type SessionUser } from "@/lib/server/auth";
import { OpError } from "@/lib/server/form";

/*
  Personal tokens for Claude. A token acts as the person who made it: their role is looked up on
  every request, so demoting or switching someone off takes effect at once. A "read" token is
  capped at viewer-style access whatever the person's role.
*/

const TOKEN_DAYS = 365;
const MAX_TOKENS = 10;

export async function createToken(me: SessionUser, input: { name: string; scope: string }) {
  if (me.mustChangePassword) throw new AuthError("Choose your own password first, then connect Claude.");
  const v = z
    .object({ name: z.string().min(2, "Name it, for example “My laptop”.").max(60), scope: z.enum(TOKEN_SCOPES, "Choose what Claude can do.") })
    .parse(input);
  const db = await getDb();
  if ((await listTokens(me.id)).length >= MAX_TOKENS) throw new OpError("You already have 10 connections. Remove one first.");
  const token = `cm_${randomBytes(32).toString("base64url")}`;
  await db.insert(schema.apiTokens).values({
    userId: me.id, name: v.name, scope: v.scope, tokenHash: sha(token), expiresAt: new Date(Date.now() + TOKEN_DAYS * 864e5),
  });
  await logActivity(me.id, "Connected Claude", `${v.name} (${v.scope === "write" ? "can make changes" : "read only"})`);
  return token;
}

export async function listTokens(userId: string) {
  const db = await getDb();
  const { id, name, scope, lastUsedAt, expiresAt, createdAt } = schema.apiTokens;
  return db.select({ id, name, scope, lastUsedAt, expiresAt, createdAt }).from(schema.apiTokens).where(eq(schema.apiTokens.userId, userId)).orderBy(desc(createdAt));
}

export async function revokeToken(userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return;
  const db = await getDb();
  const [row] = await db
    .delete(schema.apiTokens)
    .where(and(eq(schema.apiTokens.id, id), eq(schema.apiTokens.userId, userId)))
    .returning({ name: schema.apiTokens.name });
  if (row) await logActivity(userId, "Disconnected Claude", row.name);
}

export async function revokeAllTokens(userId: string) {
  const db = await getDb();
  await db.delete(schema.apiTokens).where(eq(schema.apiTokens.userId, userId));
}

export type TokenActor = Actor & { name: string; scope: TokenScope };

/** The team member behind an `Authorization: Bearer` header, or null. */
export async function actorFromBearer(header: string | null): Promise<TokenActor | null> {
  const token = header?.match(/^Bearer\s+(cm_[\w-]{43})$/i)?.[1];
  if (!token) return null;
  const db = await getDb();
  const [row] = await db
    .select({
      tokenId: schema.apiTokens.id, scope: schema.apiTokens.scope, lastUsedAt: schema.apiTokens.lastUsedAt,
      id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role,
    })
    .from(schema.apiTokens)
    .innerJoin(schema.users, eq(schema.apiTokens.userId, schema.users.id))
    .where(and(eq(schema.apiTokens.tokenHash, sha(token)), gt(schema.apiTokens.expiresAt, new Date()), eq(schema.users.active, true)))
    .limit(1);
  if (!row) return null;
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 60e3) {
    await db.update(schema.apiTokens).set({ lastUsedAt: new Date() }).where(eq(schema.apiTokens.id, row.tokenId));
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role, scope: row.scope, via: "Claude" };
}
