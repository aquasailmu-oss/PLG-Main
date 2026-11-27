import { NextResponse } from "next/server";
import { z } from "zod";
import { createOrderForToken } from "@/lib/payments/service";

// The body carries only the link token. The amount is looked up on the server.
const body = z.object({ token: z.string().max(100) });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ reason: "not_found" }, { status: 400 });
  const result = await createOrderForToken(parsed.data.token);
  if (result.ok) return NextResponse.json({ orderId: result.orderId });
  const status = result.reason === "not_found" ? 404 : result.reason === "provider_error" ? 502 : 409;
  return NextResponse.json({ reason: result.reason }, { status });
}
