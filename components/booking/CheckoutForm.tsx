"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitBooking } from "@/app/(site)/actions";
import type { FormState } from "@/lib/forms";
import type { DialCode } from "@/lib/dial-codes";
import { GENDERS } from "@/lib/guest";
import { Field, Honeypot, SelectField } from "./Field";

type Props = { selectionQuery: string; instant: boolean; defaultHotel?: string; dialCodes: DialCode[] };

export function CheckoutForm({ selectionQuery, instant, defaultHotel, dialCodes }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitBooking.bind(null, selectionQuery), {});
  const accepted = state.values?.accept === "on";

  return (
    <form action={action} className="grid gap-4">
      <Honeypot />
      <Field label="Full name" name="name" state={state} required autoComplete="name" hint="As on your NIC or passport." />
      <Field label="Email" name="email" type="email" state={state} required autoComplete="email" />
      <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <SelectField
          label="Country code"
          name="phoneCountry"
          state={state}
          placeholder="Choose"
          options={dialCodes.map((d) => [d.country, d.label] as const)}
          autoComplete="country"
        />
        <Field label="Contact number" name="phoneNumber" type="tel" state={state} required autoComplete="tel-national" />
      </div>
      <Field label="NIC or passport number" name="idNumber" state={state} required autoComplete="off" maxLength={30} />
      <div className="grid items-start gap-3 sm:grid-cols-2">
        <Field label="Age" name="age" type="number" inputMode="numeric" min={1} max={120} state={state} required />
        <SelectField label="Gender" name="gender" state={state} placeholder="Choose" options={[...GENDERS]} />
      </div>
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
      <p className="t-small">We ask for these details to identify the person booking. They are not shown on emails or receipts.</p>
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
