"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientIp, overLimit, PASSWORD_MIN } from "@/lib/server/auth";
import { attempt, str, type FormState } from "@/lib/server/form";
import { finishPasswordReset } from "@/lib/server/reset";

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const res = await attempt(async () => {
    const password = z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`).parse(String(fd.get("next") ?? ""));
    if (password !== String(fd.get("confirm") ?? "")) return { error: "The passwords don't match." };
    if (await overLimit([`reset-use:${await clientIp()}`], 20, 60)) return { error: "Too many tries. Wait an hour, then try again." };
    if (!(await finishPasswordReset(str(fd, "token"), password))) {
      return { error: "This link has expired or was already used. Ask for a new one." };
    }
    return { ok: true };
  });
  if (res.ok) redirect("/login?reset=1");
  return res;
}
