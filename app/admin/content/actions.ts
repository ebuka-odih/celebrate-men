"use server";
import { requireActionUser } from "@/lib/server/auth";
import { attempt, str, type FormState } from "@/lib/server/form";
import * as ops from "@/lib/server/ops/content";
import { CONTENT_STATUSES } from "@/db/schema";
import { z } from "zod";

export async function saveItem(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("editor");
    const id = str(fd, "id") || undefined;
    await ops.saveReel(
      me,
      {
        title: str(fd, "title"),
        chapter: str(fd, "chapter") as ops.ReelInput["chapter"],
        status: (str(fd, "status") || "idea") as ops.ReelInput["status"],
        publishOn: str(fd, "publishOn"),
        ownerId: str(fd, "ownerId"),
        notes: str(fd, "notes"),
        instagramUrl: str(fd, "instagramUrl"),
      },
      id
    );
    return { ok: true, message: id ? "Saved." : "Added to the calendar." };
  });
}

export async function setStatus(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("editor");
    await ops.setReelStatus(me, str(fd, "id"), z.enum(CONTENT_STATUSES, "Choose a status.").parse(str(fd, "status")));
    return { ok: true };
  });
}

export async function deleteItem(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    await ops.deleteReel(await requireActionUser("editor"), str(fd, "id"));
    return { ok: true, message: "Deleted." };
  });
}
