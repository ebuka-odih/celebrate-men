import "server-only";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { CHAPTER_IDS, type PRODUCT_STATUSES } from "@/db/schema";
import { logChange, requireRole, type Actor } from "@/lib/server/auth";
import { OpError } from "@/lib/server/form";
import { checkId, gone, webUrl } from "./common";

export const PRODUCT_KINDS = ["Free guide", "Gift pick"] as const;

const productSchema = z.object({
  name: z.string().trim().min(2, "Name the item.").max(120, "Keep the name under 120 characters."),
  kind: z.enum(PRODUCT_KINDS, "Choose a type."),
  description: z.string().max(400, "Keep the description under 400 characters."),
  url: webUrl("Paste the full link, starting with https://").or(z.literal("")),
  chapter: z.enum(CHAPTER_IDS, "Choose a chapter.").or(z.literal("")),
  price: z.string().max(30, "Keep the price under 30 characters."),
  imageUrl: webUrl("Paste the full image link, starting with https://").or(z.literal("")),
});
export type ProductInput = z.input<typeof productSchema>;

const refresh = () => {
  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/shop");
};

/** New items start as drafts, so nothing reaches the website until it is published. */
export async function saveProduct(me: Actor, input: ProductInput, id?: string) {
  requireRole(me, "editor");
  const v = productSchema.parse(input);
  const values = {
    name: v.name, kind: v.kind, description: v.description || null, url: v.url || null,
    chapter: v.chapter || null, price: v.price || null, imageUrl: v.imageUrl || null,
  };
  const db = await getDb();
  const [row] = id
    ? await db.update(schema.products).set(values).where(eq(schema.products.id, checkId(id, "store item"))).returning()
    : await db.insert(schema.products).values(values).returning();
  if (!row) throw gone("store item");
  await logChange(me, id ? "Updated a store item" : "Added a store item", v.name);
  refresh();
  return row;
}

/** Changes only the given fields. */
export async function patchProduct(me: Actor, id: string, patch: Partial<ProductInput>) {
  requireRole(me, "editor");
  const db = await getDb();
  const [cur] = await db.select().from(schema.products).where(eq(schema.products.id, checkId(id, "store item"))).limit(1);
  if (!cur) throw gone("store item");
  return saveProduct(
    me,
    {
      name: patch.name ?? cur.name,
      kind: patch.kind ?? (cur.kind as ProductInput["kind"]),
      description: patch.description ?? cur.description ?? "",
      url: patch.url ?? cur.url ?? "",
      chapter: patch.chapter ?? cur.chapter ?? "",
      price: patch.price ?? cur.price ?? "",
      imageUrl: patch.imageUrl ?? cur.imageUrl ?? "",
    },
    id
  );
}

export async function setProductStatus(me: Actor, id: string, status: (typeof PRODUCT_STATUSES)[number]) {
  requireRole(me, "editor");
  if (status !== "live" && status !== "draft") throw new OpError("Choose live or draft.");
  const db = await getDb();
  const [row] = await db.update(schema.products).set({ status }).where(eq(schema.products.id, checkId(id, "store item"))).returning();
  if (!row) throw gone("store item");
  await logChange(me, status === "live" ? "Published a store item" : "Unpublished a store item", row.name);
  refresh();
  return row;
}

export async function deleteProduct(me: Actor, id: string) {
  requireRole(me, "editor");
  const db = await getDb();
  const [row] = await db.delete(schema.products).where(eq(schema.products.id, checkId(id, "store item"))).returning({ name: schema.products.name });
  if (!row) throw gone("store item");
  await logChange(me, "Deleted a store item", row.name);
  refresh();
  return row;
}
