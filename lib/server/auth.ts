import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes, scrypt as _scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { Role, User } from "@/db/schema";

const scrypt = promisify(_scrypt) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;

export const SESSION_COOKIE = "cm_session";
const SESSION_DAYS = 30;
const RANK: Record<Role, number> = { viewer: 1, editor: 2, owner: 3 };

/* ---------- passwords ---------- */

const N = 16384, R = 8, P = 1, KEYLEN = 64;

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, KEYLEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [alg, n, r, p, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const key = await scrypt(pw, Buffer.from(salt, "base64"), expected.length, {
    N: +n, r: +r, p: +p, maxmem: 64 * 1024 * 1024,
  });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// A dummy hash so a wrong email takes as long as a wrong password.
let dummyHash: string | null = null;
export async function burnTime(pw: string) {
  dummyHash ??= await hashPassword("not-a-real-password");
  await verifyPassword(pw, dummyHash);
}

export function tempPassword() {
  // 4 groups of 4, easy to read out: no 0/O, 1/l/I
  const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(16);
  const s = Array.from(bytes, (b) => abc[b % abc.length]).join("");
  return s.match(/.{4}/g)!.join("-");
}

export const PASSWORD_MIN = 10;

/** Compares secrets without leaking where they differ. */
export const safeEqual = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/* ---------- sessions ---------- */

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(userId: string) {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  const ua = (await headers()).get("user-agent")?.slice(0, 200) ?? null;
  await db.insert(schema.sessions).values({ id: sha(token), userId, expiresAt, userAgent: ua });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.id, sha(token)));
  }
  jar.delete(SESSION_COOKIE);
}

export async function revokeUserSessions(userId: string, exceptCurrent = false) {
  const db = await getDb();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const keep = exceptCurrent && token ? sha(token) : null;
  await db
    .delete(schema.sessions)
    .where(keep ? and(eq(schema.sessions.userId, userId), sql`${schema.sessions.id} <> ${keep}`) : eq(schema.sessions.userId, userId));
}

export type SessionUser = Pick<User, "id" | "email" | "name" | "role" | "mustChangePassword">;

/** Whoever is making a change: a signed-in person, or Claude using that person's token. */
export type Actor = Pick<User, "id" | "email" | "role"> & { via?: "Claude" };

/** The signed-in user for this request, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const rows = await db
    .select({
      id: schema.users.id,
      email: schema.users.email,
      name: schema.users.name,
      role: schema.users.role,
      mustChangePassword: schema.users.mustChangePassword,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(and(eq(schema.sessions.id, sha(token)), gt(schema.sessions.expiresAt, new Date()), eq(schema.users.active, true)))
    .limit(1);
  return rows[0] ?? null;
});

export const can = (user: Pick<SessionUser, "role"> | null, min: Role) => !!user && RANK[user.role] >= RANK[min];

/** For pages: send signed-out visitors to the login page, and under-privileged users back to the overview. */
export async function requireUser(min: Role = "viewer") {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user, min)) redirect("/admin?denied=1");
  return user;
}

export class AuthError extends Error {}

/** For server actions: throws instead of redirecting so the form can show the message. */
export async function requireActionUser(min: Role = "viewer") {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Your session has ended. Sign in again.");
  if (!can(user, min)) throw new AuthError("You don't have permission to do that.");
  return user;
}

/** For lib/server/ops: every operation checks the role itself, however it was called. */
export function requireRole(actor: Actor, min: Role) {
  if (!can(actor, min)) throw new AuthError("You don't have permission to do that.");
}

/* ---------- rate limiting (database-backed, works across serverless instances) ---------- */

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Records an attempt for each key and returns true if any key is over its limit in the window. */
export async function overLimit(keys: string[], limit: number, windowMinutes: number) {
  const db = await getDb();
  const since = new Date(Date.now() - windowMinutes * 60e3);
  let blocked = false;
  for (const key of keys) {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(schema.loginAttempts)
      .where(and(eq(schema.loginAttempts.key, key), gt(schema.loginAttempts.createdAt, since)));
    if (n >= limit) blocked = true;
  }
  if (!blocked) await db.insert(schema.loginAttempts).values(keys.map((key) => ({ key })));
  return blocked;
}

export async function clearAttempts(key: string) {
  const db = await getDb();
  await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.key, key));
}

/* ---------- activity log ---------- */

export async function logActivity(userId: string | null, action: string, detail?: string) {
  const db = await getDb();
  await db.insert(schema.activity).values({ userId, action, detail: detail?.slice(0, 300) });
}

/** Logs a change, marking the ones Claude made on someone's behalf. */
export const logChange = (actor: Actor, action: string, detail?: string) =>
  logActivity(actor.id, actor.via ? `${action} (via ${actor.via})` : action, detail);

export const normEmail = (e: string) => e.trim().toLowerCase();
