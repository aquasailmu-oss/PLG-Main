"use client";

import { useActionState } from "react";
import { subscribeLaunch } from "@/app/(site)/actions";
import type { FormState } from "@/lib/forms";
import { Field, Honeypot } from "./Field";

/** Optional: leave an email address to hear when Stays launches. */
export function LaunchForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeLaunch, {});
  if (state.ok) {
    return (
      <p className="notice notice-ok" role="status">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="grid gap-3">
      <Honeypot />
      <Field label="Email" name="email" type="email" state={state} required autoComplete="email" />
      <p className="t-small">We will email you once, when stays launch. Nothing else.</p>
      {state.message && (
        <p className="notice notice-error" role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Sending…" : "Tell me when stays launch"}
      </button>
    </form>
  );
}
