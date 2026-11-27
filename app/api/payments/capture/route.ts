import { NextResponse } from "next/server";
import { z } from "zod";
import { captureForToken } from "@/lib/payments/service";

const body = z.object({
  token: z.string().max(100),
  orderId: z.string().min(1).max(100),
  simulate: z.literal("decline").optional(), // honoured by the mock provider only
});

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ status: "blocked", reason: "not_found" }, { status: 400 });
  const { token, orderId, simulate } = parsed.data;
  return NextResponse.json(await captureForToken(token, orderId, simulate));
}
