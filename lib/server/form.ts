import "server-only";
import { z } from "zod";
import { AuthError } from "./auth";

export type FormState = {
  ok?: boolean;
  error?: string;
  message?: string;
  /** shown once, e.g. a temporary password */
  secret?: string;
  fields?: Record<string, string>;
};

export const initialState: FormState = {};

/** An expected problem with a message that is safe to show, e.g. "That item no longer exists." */
export class OpError extends Error {}

/** Runs an action body and turns expected failures into a message for the form. */
export async function attempt(fn: () => Promise<FormState>): Promise<FormState> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AuthError || e instanceof OpError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: e.issues[0]?.message ?? "Check the form and try again." };
    // Next.js redirects are thrown; let them through
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_")) throw e;
    console.error(e);
    return { error: "Something went wrong on our side. Try again in a moment." };
  }
}

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
