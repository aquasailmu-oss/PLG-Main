"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { ClientConfig } from "@/lib/payments/types";

type Props = { token: string; amountLabel: string; config: ClientConfig };

type Message = { tone: "info" | "error"; text: string } | null;

const BLOCKED: Record<string, string> = {
  already_paid: "This payment has already been made.",
  void: "This link has been replaced. Please use the latest email from us.",
  in_progress: "A payment is already being processed. Please wait a moment, then refresh.",
  expired: "This payment link has expired. Please speak to a planner.",
  cancelled: "This booking is no longer open. Please speak to a planner.",
  sold_out: "That date has just been taken. You have not been charged. Please speak to a planner.",
  mismatch: "That payment attempt is out of date. You have not been charged. Please try again.",
  sample_item: "Online payment is not open for this item yet. Please speak to a planner.",
  provider_error: "The payment service is not responding. You have not been charged. Please try again.",
  not_found: "We could not find this payment.",
};

const DECLINED = "Your payment was declined and you have not been charged. Please try again or use another card.";

async function post<T>(url: string, body: unknown): Promise<{ ok: boolean; data: T }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, data: (await res.json()) as T };
}

export function PaymentPanel({ token, amountLabel, config }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const done = useCallback(() => router.replace(`/booking/confirmation/${token}`), [router, token]);

  const createOrder = useCallback(async (): Promise<string> => {
    setMessage(null);
    const { ok, data } = await post<{ orderId?: string; reason?: string }>("/api/payments/create", { token });
    if (ok && data.orderId) return data.orderId;
    const text = BLOCKED[data.reason ?? ""] ?? BLOCKED.provider_error;
    setMessage({ tone: "error", text });
    throw new Error(text);
  }, [token]);

  /** Returns true when the guest should pick another card for the same order. */
  const capture = useCallback(
    async (orderId: string, simulate?: "decline"): Promise<boolean> => {
      setBusy(true);
      try {
        const { data } = await post<{ status: string; retryable?: boolean; reason?: string }>("/api/payments/capture", {
          token,
          orderId,
          simulate,
        });
        if (data.status === "completed") {
          done();
          return false;
        }
        if (data.status === "declined") {
          setMessage({ tone: "error", text: DECLINED });
          return Boolean(data.retryable);
        }
        if (data.status === "blocked") {
          setMessage({ tone: "error", text: BLOCKED[data.reason ?? ""] ?? BLOCKED.provider_error });
          return false;
        }
        setConfirming(true);
      } catch {
        // The outcome is unknown: never say "failed".
        setConfirming(true);
      } finally {
        setBusy(false);
      }
      return false;
    },
    [token, done],
  );

  if (confirming) return <PaymentStatus token={token} />;

  return (
    <div className="grid gap-4">
      <div aria-live="polite">
        {message && (
          <p className={`notice ${message.tone === "error" ? "notice-error" : ""}`} role={message.tone === "error" ? "alert" : "status"}>
            {message.text}
          </p>
        )}
        {busy && <p className="notice">Processing your payment. Please keep this page open.</p>}
      </div>
      {config.kind === "paypal" ? (
        <PayPalButtons
          clientId={config.clientId}
          currency={config.currency}
          createOrder={createOrder}
          capture={capture}
          onMessage={setMessage}
        />
      ) : (
        <div className="grid gap-3 border border-dashed border-warn p-4">
          <p className="t-label text-warn">Test payment: no money moves</p>
          {(["approve", "decline"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              className={`btn ${kind === "approve" ? "btn-primary" : ""}`}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await capture(await createOrder(), kind === "decline" ? "decline" : undefined);
                } catch {
                  // createOrder has already explained why
                } finally {
                  setBusy(false);
                }
              }}
            >
              {kind === "approve" ? `Pay ${amountLabel}` : "Simulate a declined card"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type PayPalActions = { restart: () => Promise<void> };
type PayPalButtonsInstance = { render: (el: HTMLElement) => Promise<void>; close: () => Promise<void> };
type PayPalNamespace = {
  Buttons: (options: {
    style?: Record<string, string>;
    createOrder: () => Promise<string>;
    onApprove: (data: { orderID: string }, actions: PayPalActions) => Promise<void>;
    onCancel: () => void;
    onError: () => void;
  }) => PayPalButtonsInstance;
};

declare global {
  interface Window {
    paypal?: PayPalNamespace;
  }
}

let sdk: Promise<PayPalNamespace> | null = null;

function loadPayPal(clientId: string, currency: string): Promise<PayPalNamespace> {
  sdk ??= new Promise<PayPalNamespace>((resolve, reject) => {
    const script = document.createElement("script");
    const query = new URLSearchParams({ "client-id": clientId, currency, intent: "capture", components: "buttons" });
    script.src = `https://www.paypal.com/sdk/js?${query}`;
    script.async = true;
    script.onload = () => (window.paypal ? resolve(window.paypal) : reject(new Error("PayPal unavailable")));
    script.onerror = () => {
      script.remove();
      sdk = null; // allow a retry
      reject(new Error("PayPal could not load"));
    };
    document.head.appendChild(script);
  });
  return sdk;
}

/** PayPal Smart Buttons: the guest stays on our checkout page. */
function PayPalButtons({
  clientId,
  currency,
  createOrder,
  capture,
  onMessage,
}: {
  clientId: string;
  currency: string;
  createOrder: () => Promise<string>;
  capture: (orderId: string) => Promise<boolean>;
  onMessage: Dispatch<SetStateAction<Message>>;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let buttons: PayPalButtonsInstance | null = null;
    let cancelled = false;
    const target = mount.current!;
    const host = document.createElement("div");
    target.appendChild(host);

    loadPayPal(clientId, currency)
      .then(async (paypal) => {
        if (cancelled) return;
        buttons = paypal.Buttons({
          style: { layout: "vertical", shape: "rect", label: "pay" },
          createOrder,
          onApprove: async (data, actions) => {
            if (await capture(data.orderID)) await actions.restart();
          },
          onCancel: () => onMessage({ tone: "info", text: "Payment cancelled. You have not been charged; you can try again." }),
          // Keep the specific reason if createOrder has already given one.
          onError: () =>
            onMessage(
              (current) =>
                current ?? { tone: "error", text: "The payment could not be started. You have not been charged. Please try again." },
            ),
        });
        await buttons.render(host);
        if (!cancelled) setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        onMessage({ tone: "error", text: "PayPal could not load. Please check your connection and refresh the page." });
      });

    return () => {
      cancelled = true;
      buttons?.close().catch(() => {});
      host.remove();
    };
  }, [clientId, currency, createOrder, capture, onMessage]);

  return (
    <>
      {loading && <p className="t-small">Loading secure payment…</p>}
      <div ref={mount} />
    </>
  );
}

/** Polls every 2 seconds for up to a minute. The webhook is what settles it. */
export function PaymentStatus({ token }: { token: string }) {
  const router = useRouter();
  const [state, setState] = useState<"waiting" | "slow" | "failed">("waiting");

  useEffect(() => {
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      try {
        const { data } = await post<{ status: string }>("/api/payments/status", { token });
        if (["paid", "refunded", "partially_refunded"].includes(data.status)) {
          clearInterval(timer);
          router.replace(`/booking/confirmation/${token}`);
          return;
        }
        if (data.status === "failed") {
          clearInterval(timer);
          setState("failed");
          return;
        }
      } catch {
        // keep waiting
      }
      if (tries >= 30) {
        clearInterval(timer);
        setState("slow");
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [router, token]);

  if (state === "failed") {
    return (
      <div className="grid gap-3">
        <p className="notice notice-error" role="alert">
          {DECLINED}
        </p>
        <button type="button" className="btn" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <p className="notice" role="status">
      {state === "waiting"
        ? "Confirming your payment…"
        : "We are confirming your payment. You will receive an email shortly. Please do not pay again."}
    </p>
  );
}
