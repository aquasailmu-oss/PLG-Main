import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type Email = { to: string; subject: string; text: string; html: string; idempotencyKey?: string };

/** Sends through Resend. Never throws: a mail problem must not fail a booking or a webhook. */
export async function sendEmail(email: Email): Promise<boolean> {
  try {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      // Test hook: write messages to a folder instead of sending them.
      const outbox = process.env.EMAIL_OUTBOX_DIR;
      if (outbox) {
        await mkdir(outbox, { recursive: true });
        const file = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
        await writeFile(path.join(/* turbopackIgnore: true */ outbox, file), JSON.stringify(email, null, 2));
        return true;
      }
      if (process.env.NODE_ENV !== "production") {
        console.info(`[email not sent: no RESEND_API_KEY]\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}`);
      } else {
        // No body in production logs: it can contain a private payment link.
        console.warn(`[email not sent: no RESEND_API_KEY] ${email.subject}`);
      }
      return false;
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(email.idempotencyKey ? { "Idempotency-Key": email.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "PrimaLuxGo <onboarding@resend.dev>",
        to: [email.to],
        reply_to: process.env.ADMIN_NOTIFY_EMAIL || undefined,
        subject: email.subject,
        text: email.text,
        html: email.html,
      }),
    });
    if (!res.ok) console.error(`[email failed] ${res.status} ${email.subject}`);
    return res.ok;
  } catch (error) {
    console.error(`[email failed] ${email.subject}`, error instanceof Error ? error.message : error);
    return false;
  }
}
