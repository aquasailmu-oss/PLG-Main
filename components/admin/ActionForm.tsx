"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { AdminState } from "@/lib/admin/state";

type Props = {
  action: (state: AdminState, form: FormData) => Promise<AdminState>;
  children: React.ReactNode;
  className?: string;
  confirm?: string;
  resetOnSuccess?: boolean;
};

/** Submits to a server action, keeps typed values, and shows the result. */
export function ActionForm({ action, children, className = "grid gap-3", confirm, resetOnSuccess }: Props) {
  const [state, run, pending] = useActionState<AdminState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      className={className}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(data));
      }}
    >
      {children}
      {state.message && (
        <p className={`notice ${state.ok ? "notice-ok" : "notice-error"}`} role={state.ok ? "status" : "alert"}>
          {state.message}
        </p>
      )}
      {state.link && (
        <label className="field">
          <span>Payment link (shown once; copy it if you want to send it by WhatsApp)</span>
          <input className="input" readOnly value={state.link} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </form>
  );
}
