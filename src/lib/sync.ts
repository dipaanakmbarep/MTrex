import { METREX_ERRORS } from "@/lib/errors";
import {
  getUnsyncedTransactions,
  markTransactionsSyncStatus,
} from "@/lib/db";

export interface SyncOutcome {
  ok: boolean;
  mode: "synced" | "local-only" | "offline" | "empty" | "error";
  syncedCount: number;
  failedCount: number;
  message?: string;
}

export interface EntitySyncOutcome {
  ok: boolean;
  mode: "synced" | "local-only" | "offline" | "error";
  message?: string;
}

const BACKOFF_BASE_MS = 1000;
const MAX_ATTEMPTS = 3;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function pullBootstrapFromServer(): Promise<{
  ok: boolean;
  data?: Record<string, unknown>;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false };
  }
  try {
    const res = await fetch("/api/sync", { cache: "no-store" });
    if (!res.ok) return { ok: false };
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      data?: Record<string, unknown>;
    } | null;
    if (!json?.ok || !json.data || typeof json.data !== "object") {
      return { ok: false };
    }
    return { ok: true, data: json.data };
  } catch {
    return { ok: false };
  }
}

export async function checkServerHealth(): Promise<{
  ok: boolean;
  gasConfigured: boolean;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, gasConfigured: false };
  }
  try {
    const res = await fetch("/api/health", { cache: "no-store" });
    if (!res.ok) return { ok: false, gasConfigured: false };
    const data = (await res.json()) as { ok?: boolean; gasConfigured?: boolean };
    return {
      ok: Boolean(data.ok),
      gasConfigured: Boolean(data.gasConfigured),
    };
  } catch {
    return { ok: false, gasConfigured: false };
  }
}

export async function syncPendingTransactions(): Promise<SyncOutcome> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      ok: false,
      mode: "offline",
      syncedCount: 0,
      failedCount: 0,
      message: METREX_ERRORS.OFFLINE,
    };
  }

  const queue = await getUnsyncedTransactions();
  if (queue.length === 0) {
    return {
      ok: true,
      mode: "empty",
      syncedCount: 0,
      failedCount: 0,
    };
  }

  const ids = queue.map((t) => t.transaction_id);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactions: queue }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        mode?: string;
        code?: string;
        message?: string;
        synced_ids?: string[];
        duplicate_ids?: string[];
      } | null;

      if (payload?.code === "GAS_NOT_CONFIGURED" || payload?.mode === "local-only") {
        return {
          ok: true,
          mode: "local-only",
          syncedCount: 0,
          failedCount: 0,
        };
      }

      if (response.status === 401 || response.status === 403) {
        await markTransactionsSyncStatus(ids, "failed");
        return {
          ok: false,
          mode: "error",
          syncedCount: 0,
          failedCount: ids.length,
          message: METREX_ERRORS.AUTH_ERROR,
        };
      }

      if (response.ok && payload?.ok) {
        const acked = new Set<string>([
          ...(payload.synced_ids ?? []),
          ...(payload.duplicate_ids ?? []),
        ]);
        const finalSyncedIds = acked.size > 0 ? Array.from(acked) : ids;
        await markTransactionsSyncStatus(finalSyncedIds, "synced");
        return {
          ok: true,
          mode: "synced",
          syncedCount: finalSyncedIds.length,
          failedCount: Math.max(0, ids.length - finalSyncedIds.length),
        };
      }

      const isTransient = response.status >= 500 || response.status === 429;
      if (!isTransient || attempt === MAX_ATTEMPTS) {
        await markTransactionsSyncStatus(ids, "failed");
        return {
          ok: false,
          mode: "error",
          syncedCount: 0,
          failedCount: ids.length,
          message: payload?.message || METREX_ERRORS.SYNC_FAILED,
        };
      }
    } catch {
      if (attempt === MAX_ATTEMPTS) {
        await markTransactionsSyncStatus(ids, "failed");
        return {
          ok: false,
          mode: "error",
          syncedCount: 0,
          failedCount: ids.length,
          message: METREX_ERRORS.SYNC_FAILED,
        };
      }
    }

    const jitter = Math.floor(Math.random() * 250);
    await sleep(BACKOFF_BASE_MS * Math.pow(2, attempt - 1) + jitter);
  }

  return {
    ok: false,
    mode: "error",
    syncedCount: 0,
    failedCount: ids.length,
    message: METREX_ERRORS.SYNC_FAILED,
  };
}

export async function syncEntityToServer(
  entityType:
    | "accounts"
    | "categories"
    | "savings"
    | "savings_contributions"
    | "wishlist"
    | "audits",
  operation: "create" | "update" | "delete",
  id: string,
  payload?: Record<string, unknown>
): Promise<EntitySyncOutcome> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return {
      ok: false,
      mode: "offline",
      message: METREX_ERRORS.OFFLINE,
    };
  }
  try {
    const res = await fetch("/api/entities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity_type: entityType,
        operation,
        id,
        payload,
      }),
    });

    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      mode?: string;
      code?: string;
      message?: string;
    } | null;

    if (data?.code === "GAS_NOT_CONFIGURED" || data?.mode === "local-only") {
      return { ok: true, mode: "local-only" };
    }

    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        mode: "error",
        message: data?.message || METREX_ERRORS.GAS_ERROR,
      };
    }

    return { ok: true, mode: "synced" };
  } catch {
    return {
      ok: false,
      mode: "error",
      message: METREX_ERRORS.GAS_ERROR,
    };
  }
}

export async function deleteTransactionOnServer(
  transactionId: string
): Promise<EntitySyncOutcome> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ok: false, mode: "offline", message: METREX_ERRORS.OFFLINE };
  }
  try {
    const res = await fetch(
      `/api/transactions?transaction_id=${encodeURIComponent(transactionId)}`,
      { method: "DELETE" }
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      mode?: string;
      code?: string;
      message?: string;
    } | null;

    if (data?.code === "GAS_NOT_CONFIGURED" || data?.mode === "local-only") {
      return { ok: true, mode: "local-only" };
    }
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        mode: "error",
        message: data?.message || METREX_ERRORS.GAS_ERROR,
      };
    }
    return { ok: true, mode: "synced" };
  } catch {
    return { ok: false, mode: "error", message: METREX_ERRORS.GAS_ERROR };
  }
}
