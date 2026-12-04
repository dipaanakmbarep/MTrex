import { NextResponse } from "next/server";
import { z } from "zod";
import { TransactionSchema } from "@/lib/schemas";
import { callGas, isGasConfigured } from "@/lib/gas-client";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { METREX_ERRORS } from "@/lib/errors";

const DeleteQuerySchema = z.object({
  transaction_id: z.string().uuid(),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(`tx:post:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: METREX_ERRORS.GAS_ERROR },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, message: METREX_ERRORS.EMPTY_AMOUNT },
      { status: 400 }
    );
  }

  const action =
    body?.operation === "update" ? "update_transaction" : "create_transaction";
  const parsed = TransactionSchema.safeParse(body);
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

  const result = await callGas(action, parsed.data);

  if (!result.ok) {
    const status = result.errorCode === "AUTH_ERROR" ? 401 : 502;
    return NextResponse.json(
      { ok: false, message: result.message || METREX_ERRORS.GAS_ERROR },
      { status }
    );
  }

  return NextResponse.json({ ok: true, data: result.data });
}

export async function DELETE(request: Request) {
  const rl = checkRateLimit(`tx:delete:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: METREX_ERRORS.GAS_ERROR },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const url = new URL(request.url);
  const parsed = DeleteQuerySchema.safeParse({
    transaction_id: url.searchParams.get("transaction_id"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "ID transaksi tidak valid." },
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

  const result = await callGas("delete_transaction", {
    transaction_id: parsed.data.transaction_id,
  });

  if (!result.ok) {
    const status = result.errorCode === "AUTH_ERROR" ? 401 : 502;
    return NextResponse.json(
      { ok: false, message: result.message || METREX_ERRORS.GAS_ERROR },
      { status }
    );
  }

  return NextResponse.json({ ok: true });
}
