import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { CONTACT_EMAIL, POSTAL_ADDRESS } from "@/lib/content";
import { siteUrl } from "@/lib/site";

/*
  Resend client. The only place that talks to https://api.resend.com.
  - Every request has a timeout.
  - Sends are not retried here. Batch sends carry an Idempotency-Key, so the caller can
    safely resend the same batch after a failure (Resend keeps keys for 24 hours).
*/

const API = process.env.RESEND_API_URL || "https://api.resend.com"; // the override is for tests
const TIMEOUT_MS = 20_000;
export const BATCH_SIZE = 100; // Resend's batch limit

export class EmailNotConfigured extends Error {}
export class EmailProviderError extends Error {
  constructor(message: string, readonly status: number, readonly retryable: boolean) {
    super(message);
  }
}

export function emailConfig() {
  const apiKey = process.env.RESEND_API_KEY ?? "";
  const from = process.env.LETTER_FROM ?? "";
  const secret = process.env.EMAIL_SECRET ?? "";
  const missing = [!apiKey && "RESEND_API_KEY", !from && "LETTER_FROM", !secret && "EMAIL_SECRET"].filter(Boolean) as string[];
  return { apiKey, from, secret, replyTo: process.env.LETTER_REPLY_TO || undefined, missing };
}

function requireConfig() {
  const c = emailConfig();
  if (c.missing.length) throw new EmailNotConfigured(`Email isn't set up yet. Add ${c.missing.join(", ")} to the environment.`);
  return c;
}

/* ---------- unsubscribe links (signed, so nobody can unsubscribe someone else) ---------- */

export function unsubscribeToken(subscriberId: string) {
  return createHmac("sha256", requireConfig().secret).update(`unsub:${subscriberId}`).digest("base64url").slice(0, 32);
}

export function checkUnsubscribeToken(subscriberId: string, token: string) {
  const secret = process.env.EMAIL_SECRET;
  if (!secret || !subscriberId || !token) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`unsub:${subscriberId}`).digest("base64url").slice(0, 32));
  const got = Buffer.from(token);
  return got.length === expected.length && timingSafeEqual(got, expected);
}

const unsubLinks = (subscriberId: string) => {
  const q = new URLSearchParams({ s: subscriberId, t: unsubscribeToken(subscriberId) });
  return { page: `${siteUrl()}/unsubscribe?${q}`, oneClick: `${siteUrl()}/api/unsubscribe?${q}` };
};

/* ---------- rendering ---------- */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Plain text in, simple email out. Blank lines make paragraphs; bare https:// links become clickable. */
export function renderLetter(body: string, unsubscribeUrl: string) {
  const paras = body.trim().split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const linkify = (s: string) => esc(s).replace(/https:\/\/[^\s<]+[^\s<.,;:!?)]/g, (u) => `<a href="${u}" style="color:#8f6c33">${u}</a>`);
  const html = `<!doctype html><html><body style="margin:0;background:#f3eadc;padding:32px 16px">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:10px;padding:32px 28px;font:17px/1.6 Georgia,serif;color:#2b0d10">
<p style="margin:0 0 24px;font:700 13px/1 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#8f6c33">Celebrate Men</p>
${paras.map((p) => `<p style="margin:0 0 16px">${linkify(p).replace(/\n/g, "<br>")}</p>`).join("\n")}
</div>
<p style="max-width:560px;margin:20px auto 0;font:13px/1.5 Arial,sans-serif;color:#7a6455;text-align:center">
You get this because you signed up at ${esc(siteUrl().replace(/^https?:\/\//, ""))}.<br>
<a href="${esc(unsubscribeUrl)}" style="color:#7a6455">Unsubscribe</a>${POSTAL_ADDRESS ? ` · ${esc(POSTAL_ADDRESS)}` : ""}${CONTACT_EMAIL ? ` · ${esc(CONTACT_EMAIL)}` : ""}
</p></body></html>`;
  const text = `${paras.join("\n\n")}\n\n—\nUnsubscribe: ${unsubscribeUrl}${POSTAL_ADDRESS ? `\n${POSTAL_ADDRESS}` : ""}`;
  return { html, text };
}

/* ---------- HTTP ---------- */

async function call(path: string, payload: unknown, idempotencyKey?: string) {
  const { apiKey } = requireConfig();
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    throw new EmailProviderError(timeout ? "Resend didn't answer in time." : "Couldn't reach Resend.", 0, true);
  }
  if (res.ok) return res.json().catch(() => ({}));
  let msg = `Resend returned ${res.status}.`;
  try {
    const j = (await res.json()) as { message?: string };
    if (j?.message) msg = `Resend: ${j.message}`;
  } catch { /* keep the status message */ }
  // 429 and 5xx are worth trying again later; 4xx means the request or account needs fixing.
  throw new EmailProviderError(msg, res.status, res.status === 429 || res.status >= 500);
}

export type Recipient = { id: string; email: string };

/** Sends one letter to up to 100 subscribers, each with their own unsubscribe link. */
export async function sendLetterBatch(subject: string, body: string, recipients: Recipient[], idempotencyKey: string) {
  const { from, replyTo } = requireConfig();
  const emails = recipients.map((r) => {
    const links = unsubLinks(r.id);
    const { html, text } = renderLetter(body, links.page);
    return {
      from,
      to: [r.email],
      subject,
      html,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
      headers: {
        // Lets Gmail and Apple Mail show their own "Unsubscribe" button (RFC 8058).
        "List-Unsubscribe": `<${links.oneClick}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    };
  });
  await call("/emails/batch", emails, idempotencyKey);
}

/** A single test copy to a team member. The unsubscribe link goes to the page without a token. */
export async function sendTestLetter(subject: string, body: string, to: string) {
  const { from, replyTo } = requireConfig();
  const { html, text } = renderLetter(body, `${siteUrl()}/unsubscribe`);
  await call("/emails", { from, to: [to], subject: `[Test] ${subject}`, html, text, ...(replyTo ? { reply_to: replyTo } : {}) });
}

export async function sendPasswordReset(to: string, link: string) {
  const { from } = requireConfig();
  const text = `Someone asked to reset the password for your Celebrate Men dashboard account.\n\nChoose a new one here. The link works once, for one hour:\n${link}\n\nIf this wasn't you, ignore this email. Your password hasn't changed.`;
  const html = `<!doctype html><html><body style="font:16px/1.6 Arial,sans-serif;color:#2b0d10;padding:24px"><p>Someone asked to reset the password for your Celebrate Men dashboard account.</p><p><a href="${esc(link)}" style="color:#8f6c33">Choose a new password</a></p><p>The link works once, for one hour. If this wasn't you, ignore this email. Your password hasn't changed.</p></body></html>`;
  await call("/emails", { from, to: [to], subject: "Reset your Celebrate Men password", html, text });
}
