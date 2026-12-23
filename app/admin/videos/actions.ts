"use server";
import { requireActionUser } from "@/lib/server/auth";
import { attempt, str, type FormState } from "@/lib/server/form";
import * as ops from "@/lib/server/ops/videos";
import type { ChannelId } from "@/db/schema";

export async function addVideo(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("editor");
    const v = await ops.addVideo(me, { url: str(fd, "url"), title: str(fd, "title"), channel: str(fd, "channel") as ChannelId });
    return { ok: true, message: `${v.title} is now on the website.` };
  });
}

export async function deleteVideo(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    await ops.removeVideo(await requireActionUser("editor"), str(fd, "id"));
    return { ok: true };
  });
}
