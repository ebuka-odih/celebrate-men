import "server-only";
import { and, asc, desc, eq, gte, ilike, lt, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

const DAY = 864e5;
const startOfDay = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

export async function overviewData() {
  const db = await getDb();
  const today = startOfDay();
  const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY);
  const nextMonday = new Date(monday.getTime() + 7 * DAY);
  const d30 = new Date(Date.now() - 30 * DAY);

  const [subs] = await db
    .select({
      total: sql<number>`count(*) filter (where ${schema.subscribers.status} = 'active')::int`,
      recent: sql<number>`count(*) filter (where ${gte(schema.subscribers.createdAt, d30)} and ${schema.subscribers.status} = 'active')::int`,
    })
    .from(schema.subscribers);

  const [week] = await db
    .select({
      planned: sql<number>`count(*)::int`,
      posted: sql<number>`count(*) filter (where ${schema.contentItems.status} = 'posted')::int`,
    })
    .from(schema.contentItems)
    .where(and(gte(schema.contentItems.publishOn, monday), lt(schema.contentItems.publishOn, nextMonday)));

  const [ideas] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.contentItems)
    .where(eq(schema.contentItems.status, "idea"));

  const [store] = await db
    .select({ live: sql<number>`count(*) filter (where ${schema.products.status} = 'live')::int`, all: sql<number>`count(*)::int` })
    .from(schema.products);

  const upcoming = await db
    .select()
    .from(schema.contentItems)
    .where(and(gte(schema.contentItems.publishOn, today), sql`${schema.contentItems.status} <> 'posted'`))
    .orderBy(asc(schema.contentItems.publishOn))
    .limit(5);

  const recentSubs = await db.select().from(schema.subscribers).orderBy(desc(schema.subscribers.createdAt)).limit(5);

  const recentActivity = await db
    .select({ id: schema.activity.id, action: schema.activity.action, detail: schema.activity.detail, at: schema.activity.createdAt, who: schema.users.name })
    .from(schema.activity)
    .leftJoin(schema.users, eq(schema.activity.userId, schema.users.id))
    .orderBy(desc(schema.activity.createdAt))
    .limit(8);

  return { subs, week, ideas: ideas.n, store, upcoming, recentSubs, recentActivity, growth: await subscriberGrowth() };
}

/** Active subscribers at the end of each of the last 12 weeks. */
export async function subscriberGrowth(weeks = 12) {
  const db = await getDb();
  const end = startOfDay(new Date(Date.now() + DAY));
  const points: { label: string; value: number }[] = [];
  const rows = await db
    .select({ at: schema.subscribers.createdAt })
    .from(schema.subscribers)
    .where(eq(schema.subscribers.status, "active"));
  for (let i = weeks - 1; i >= 0; i--) {
    const cut = new Date(end.getTime() - i * 7 * DAY);
    points.push({
      label: cut.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
      value: rows.filter((r) => r.at < cut).length,
    });
  }
  return points;
}

export async function listContent() {
  const db = await getDb();
  return db
    .select({ item: schema.contentItems, owner: schema.users.name })
    .from(schema.contentItems)
    .leftJoin(schema.users, eq(schema.contentItems.ownerId, schema.users.id))
    .orderBy(sql`${schema.contentItems.publishOn} asc nulls last`, desc(schema.contentItems.createdAt));
}

export async function listTeam() {
  const db = await getDb();
  return db
    .select({
      id: schema.users.id, name: schema.users.name, email: schema.users.email, role: schema.users.role,
      active: schema.users.active, lastLoginAt: schema.users.lastLoginAt, createdAt: schema.users.createdAt,
      mustChangePassword: schema.users.mustChangePassword,
    })
    .from(schema.users)
    .orderBy(asc(schema.users.createdAt));
}

export async function listSubscribers(q: string, status: string, limit = 200) {
  const db = await getDb();
  const where = and(
    q ? or(ilike(schema.subscribers.email, `%${q}%`), ilike(schema.subscribers.name, `%${q}%`), ilike(schema.subscribers.source, `%${q}%`)) : undefined,
    status === "active" || status === "unsubscribed" ? eq(schema.subscribers.status, status) : undefined
  );
  const rows = await db.select().from(schema.subscribers).where(where).orderBy(desc(schema.subscribers.createdAt)).limit(limit);
  const sources = await db
    .select({ source: schema.subscribers.source, n: sql<number>`count(*)::int` })
    .from(schema.subscribers)
    .where(eq(schema.subscribers.status, "active"))
    .groupBy(schema.subscribers.source)
    .orderBy(desc(sql`count(*)`));
  return { rows, sources };
}

export async function listProducts() {
  const db = await getDb();
  return db.select().from(schema.products).orderBy(desc(schema.products.createdAt));
}

/** Answers to the shop page's question, by idea id. */
export async function shopIdeaVotes(): Promise<Record<string, number>> {
  const db = await getDb();
  const rows = await db.select().from(schema.shopVotes);
  return Object.fromEntries(rows.map((r) => [r.idea, r.votes]));
}
