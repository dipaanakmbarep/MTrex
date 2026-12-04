import { NextResponse } from "next/server";
import { SyncBatchSchema } from "@/lib/schemas";
import { callGas, callGasGet, isGasConfigured } from "@/lib/gas-client";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { METREX_ERRORS } from "@/lib/errors";

export async function GET(request: Request) {
  const rl = checkRateLimit(`sync:get:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: METREX_ERRORS.GAS_ERROR },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isGasConfigured()) {
    return NextResponse.json({
      ok: false,
      mode: "local-only",
      code: "GAS_NOT_CONFIGURED",
    });
  }

  const result = await callGasGet("bootstrap");
  if (!result.ok) {
    const status = result.errorCode === "AUTH_ERROR" ? 401 : 502;
    return NextResponse.json(
      { ok: false, message: result.message || METREX_ERRORS.GAS_ERROR },
      { status }
    );
  }

  return NextResponse.json({ ok: true, data: result.data });
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`sync:post:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: METREX_ERRORS.GAS_ERROR },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: METREX_ERRORS.EMPTY_AMOUNT },
      { status: 400 }
    );
  }

  const parsed = SyncBatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message || METREX_ERRORS.EMPTY_AMOUNT,
      },
      { status: 400 }
    );
  }

  if (!isGasConfigured()) {
    return NextResponse.json({
      ok: false,
      mode: "local-only",
      code: "GAS_NOT_CONFIGURED",
    });
  }

  const result = await callGas<{
    synced_ids?: string[];
    duplicate_ids?: string[];
  }>("sync_transactions", {
    transactions: parsed.data.transactions,
  });

  if (!result.ok) {
    const status = result.errorCode === "AUTH_ERROR" ? 401 : 502;
    return NextResponse.json(
      { ok: false, message: result.message || METREX_ERRORS.GAS_ERROR },
      { status }
    );
  }

  return NextResponse.json({
    ok: true,
    synced_ids:
      result.data?.synced_ids ??
      parsed.data.transactions.map((t) => t.transaction_id),
    duplicate_ids: result.data?.duplicate_ids ?? [],
  });
}
