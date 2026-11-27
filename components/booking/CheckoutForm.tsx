"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitBooking } from "@/app/(site)/actions";
import type { FormState } from "@/lib/forms";
import { Field, Honeypot } from "./Field";

type Props = { selectionQuery: string; instant: boolean; defaultHotel?: string };

export function CheckoutForm({ selectionQuery, instant, defaultHotel }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitBooking.bind(null, selectionQuery), {});
  const accepted = state.values?.accept === "on";

  return (
    <form action={action} className="grid gap-4">
      <Honeypot />
      <Field label="Name" name="name" state={state} required autoComplete="name" />
      <Field label="Email" name="email" type="email" state={state} required autoComplete="email" />
      <Field label="Phone or WhatsApp" name="phone" type="tel" state={state} autoComplete="tel" />
      <Field label="Your hotel or address" name="hotel" state={state} defaultValue={defaultHotel} />
      <Field label="Anything we should know" name="notes" as="textarea" state={state} />
      <div>
        <label className="check">
          <input type="checkbox" name="accept" required defaultChecked={accepted} key={String(accepted)} />
          <span>
            I accept the{" "}
            <Link href="/legal/terms" className="link" target="_blank">
              terms
            </Link>
            , the{" "}
            <Link href="/legal/cancellation" className="link" target="_blank">
              cancellation policy
            </Link>{" "}
            and the{" "}
            <Link href="/legal/privacy" className="link" target="_blank">
              privacy notice
            </Link>
            .
          </span>
        </label>
        {state.errors?.accept && <small className="text-base text-error">{state.errors.accept}</small>}
      </div>
      {state.message && (
        <p className="notice notice-error" role="alert">
          {state.message}
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "One moment…" : instant ? "Continue to payment" : "Send request"}
      </button>
    </form>
  );
}
