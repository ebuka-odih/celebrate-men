"use server";
import { after } from "next/server";
import { z } from "zod";
import { clientIp, normEmail, overLimit } from "@/lib/server/auth";
import { emailConfig } from "@/lib/server/email";
import { attempt, str, type FormState } from "@/lib/server/form";
import { startPasswordReset } from "@/lib/server/reset";

export async function requestReset(_: FormState, fd: FormData): Promise<FormState> {
  return attempt(async () => {
    if (emailConfig().missing.length) return { error: "Email isn't set up yet. Ask an owner to reset your password from Team." };
    const parsed = z.email().safeParse(normEmail(str(fd, "email")));
    if (!parsed.success) return { error: "Enter an email address like name@example.com." };
    if (await overLimit([`reset:${parsed.data}`, `reset-ip:${await clientIp()}`], 4, 60)) {
      return { error: "Too many requests. Wait an hour, then try again." };
    }
    // Runs after the reply, so neither the wording nor the timing shows whether the account exists.
    after(() => startPasswordReset(parsed.data).catch((e) => console.error("[reset] email failed", e)));
    return { ok: true, message: "If that email is on the team, a reset link is on its way. It works for one hour." };
  });
}
