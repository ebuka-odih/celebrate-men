"use server";
import { requireActionUser } from "@/lib/server/auth";
import { attempt, str, type FormState } from "@/lib/server/form";
import * as ops from "@/lib/server/ops/letters";

export async function saveLetter(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("editor");
    const { unscheduled } = await ops.saveLetter(
      me,
      { subject: str(fd, "subject"), body: String(fd.get("body") ?? "") },
      str(fd, "id") || undefined
    );
    return { ok: true, message: unscheduled ? "Saved. The schedule was cleared, so an owner needs to set it again." : "Draft saved." };
  });
}

export async function sendTest(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("editor");
    await ops.sendTest(me, str(fd, "id"));
    return { ok: true, message: `Test sent to ${me.email}.` };
  });
}

export async function deleteLetter(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    await ops.deleteLetter(await requireActionUser("editor"), str(fd, "id"));
    return { ok: true };
  });
}

export async function scheduleLetter(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const me = await requireActionUser("owner");
    if (!process.env.CRON_SECRET) return { error: "Add CRON_SECRET to the environment first, or nothing will send it." };
    const day = str(fd, "day");
    if (!day) return { error: "Choose a day." };
    await ops.scheduleLetter(me, str(fd, "id"), day);
    return { ok: true };
  });
}

export async function cancelSchedule(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    await ops.scheduleLetter(await requireActionUser("owner"), str(fd, "id"), "");
    return { ok: true };
  });
}

export async function sendLetter(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    const sent = await ops.sendLetter(await requireActionUser("owner"), str(fd, "id"));
    return { ok: true, message: sent ? `Sent to ${sent.toLocaleString("en-GB")} subscribers.` : "Nobody is subscribed yet, so nothing was sent." };
  });
}
