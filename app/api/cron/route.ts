import { lt } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { safeEqual } from "@/lib/server/auth";
import { sendDueLetters } from "@/lib/server/ops/letters";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Called once a day by Vercel Cron (vercel.json), which sends CRON_SECRET as a bearer token.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const letters = await sendDueLetters();

  // Housekeeping: drop expired sign-ins and links, and rate-limit records (they hold IP addresses).
  const db = await getDb();
  const now = new Date();
  await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, now));
  await db.delete(schema.passwordResets).where(lt(schema.passwordResets.expiresAt, now));
  await db.delete(schema.apiTokens).where(lt(schema.apiTokens.expiresAt, now));
  await db.delete(schema.loginAttempts).where(lt(schema.loginAttempts.createdAt, new Date(now.getTime() - 7 * 864e5)));

  return Response.json({ letters }, { status: letters.failed ? 500 : 200 });
}
