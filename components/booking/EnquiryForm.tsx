"use client";

import { useActionState } from "react";
import { submitEnquiry } from "@/app/(site)/actions";
import type { FormState } from "@/lib/forms";
import { Field, Honeypot } from "./Field";

type Props = {
  itemSlug?: string;
  withDates?: boolean;
  submitLabel?: string;
};

export function EnquiryForm({ itemSlug, withDates = false, submitLabel = "Send message" }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitEnquiry, {});

  if (state.ok) {
    return (
      <p className="notice notice-ok" role="status">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="grid gap-4">
      {itemSlug && <input type="hidden" name="item" value={itemSlug} />}
      <Honeypot />
      <Field label="Name" name="name" state={state} required autoComplete="name" />
      <Field label="Email" name="email" type="email" state={state} required autoComplete="email" />
      <Field label="Phone or WhatsApp" name="phone" type="tel" state={state} autoComplete="tel" />
      {withDates && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="From" name="dateFrom" type="date" state={state} />
          <Field label="To" name="dateTo" type="date" state={state} />
          <div className="col-span-2">
            <Field label="Guests" name="guests" type="number" min={1} max={500} state={state} />
          </div>
        </div>
      )}
      <Field label="Message" name="message" as="textarea" state={state} required />
      {state.message && (
        <p className="notice notice-error" role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Sending…" : submitLabel}
      </button>
    </form>
  );
}
