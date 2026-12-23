import "server-only";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { CHANNEL_IDS } from "@/db/schema";
import { logChange, requireRole, type Actor } from "@/lib/server/auth";
import { OpError } from "@/lib/server/form";
import { youtubeId } from "@/lib/media";
import { checkId, gone } from "./common";

const videoSchema = z.object({
  title: z.string().trim().min(2, "Give the video a title.").max(140, "Keep the title under 140 characters."),
  channel: z.enum(CHANNEL_IDS, "Choose a channel."),
});

const refresh = () => {
  revalidatePath("/admin/videos");
  revalidatePath("/");
};

export async function addVideo(me: Actor, input: { url: string } & z.input<typeof videoSchema>) {
  requireRole(me, "editor");
  const yt = youtubeId(input.url);
  if (!yt) throw new OpError("Paste a YouTube link, like https://www.youtube.com/watch?v=… or a Shorts link.");
  const v = videoSchema.parse(input);
  const db = await getDb();
  const [row] = await db
    .insert(schema.videos)
    .values({ ...v, youtubeId: yt.id, isShort: yt.isShort })
    .onConflictDoNothing()
    .returning();
  if (!row) throw new OpError("That video is already on the site.");
  await logChange(me, "Added a video", v.title);
  refresh();
  return row;
}

export async function removeVideo(me: Actor, id: string) {
  requireRole(me, "editor");
  const db = await getDb();
  const [row] = await db.delete(schema.videos).where(eq(schema.videos.id, checkId(id, "video"))).returning({ title: schema.videos.title });
  if (!row) throw gone("video");
  await logChange(me, "Removed a video", row.title);
  refresh();
  return row;
}
