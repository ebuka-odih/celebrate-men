"use server";
import { unsubscribeBySignedLink } from "@/lib/server/unsubscribe";
import { str, type FormState } from "@/lib/server/form";

export async function confirmUnsubscribe(_: FormState, fd: FormData): Promise<FormState> {
  const ok = await unsubscribeBySignedLink(str(fd, "s"), str(fd, "t"));
  return ok
    ? { ok: true, message: "Done. You won't get the letter again." }
    : { error: "This link doesn't work. Use the unsubscribe link from your latest letter, or reply to it and we'll remove you." };
}
