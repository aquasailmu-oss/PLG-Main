import { NextResponse } from "next/server";
import { z } from "zod";
import { paymentStatus } from "@/lib/payments/service";

// POST, so that the token never lands in a query string.
const body = z.object({ token: z.string().max(100) });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  const status = parsed.success ? await paymentStatus(parsed.data.token) : null;
  if (!status) return NextResponse.json({ status: "not_found" }, { status: 404 });
  return NextResponse.json({ status });
}
