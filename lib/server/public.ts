import "server-only";
import { desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { Product, Video } from "@/db/schema";

/*
  Data for the public homepage. If the database can't be reached (for example during a build
  without DATABASE_URL), the page still renders with empty sections instead of failing.
*/

export async function homeData(): Promise<{ videos: Video[]; products: Product[] }> {
  try {
    const db = await getDb();
    const [videos, products] = await Promise.all([
      db.select().from(schema.videos).orderBy(desc(schema.videos.createdAt)).limit(60),
      db.select().from(schema.products).where(eq(schema.products.status, "live")).orderBy(desc(schema.products.createdAt)).limit(200),
    ]);
    return { videos, products };
  } catch (e) {
    console.error("[home] database unavailable, rendering without videos/shop", e);
    return { videos: [], products: [] };
  }
}
