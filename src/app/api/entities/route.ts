import { NextResponse } from "next/server";
import { EntityMutationSchema } from "@/lib/schemas";
import { callGas, isGasConfigured } from "@/lib/gas-client";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { METREX_ERRORS } from "@/lib/errors";

const ACTION_MAP: Record<
  string,
  Partial<Record<"create" | "update" | "delete", string>>
> = {
  accounts: {
    update: "update_account_opening_balance",
  },
  categories: {
    create: "create_category",
    update: "update_category",
    delete: "delete_category",
  },
  savings: {
    create: "create_saving",
    update: "update_saving",
    delete: "delete_saving",
  },
  savings_contributions: {
    create: "create_saving_contribution",
    delete: "delete_saving_contribution",
  },
  wishlist: {
    create: "create_wishlist",
    update: "update_wishlist",
    delete: "delete_wishlist",
  },
  audits: {
    create: "create_audit",
    delete: "delete_audit",
  },
};

const ID_FIELD_MAP: Record<string, string> = {
  accounts: "account_id",
  categories: "category_id",
  savings: "saving_id",
  savings_contributions: "contribution_id",
  wishlist: "wishlist_id",
  audits: "audit_id",
};

export async function POST(request: Request) {
  const rl = checkRateLimit(`entities:post:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: METREX_ERRORS.GAS_ERROR },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Data permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = EntityMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message || "Data tidak valid.",
      },
      { status: 400 }
    );
  }

  const { entity_type, operation, id, payload } = parsed.data;
  const gasAction = ACTION_MAP[entity_type]?.[operation];
  if (!gasAction) {
    return NextResponse.json(
      { ok: false, message: "Operasi entitas tidak didukung." },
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

  const idField = ID_FIELD_MAP[entity_type];
  const gasPayload: Record<string, unknown> =
    operation === "delete"
      ? { [idField]: id }
      : { ...(payload ?? {}), [idField]: id };

  const result = await callGas(gasAction, gasPayload);

  if (!result.ok) {
    const status = result.errorCode === "AUTH_ERROR" ? 401 : 502;
    return NextResponse.json(
      { ok: false, message: result.message || METREX_ERRORS.GAS_ERROR },
      { status }
    );
  }

  return NextResponse.json({ ok: true, data: result.data });
}
