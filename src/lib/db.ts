import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_CATEGORIES,
  type Account,
  type AuditLog,
  type AuditRecord,
  type Category,
  type MeTrexSnapshot,
  type Saving,
  type SavingsContribution,
  type SyncStatus,
  type Transaction,
  type WishlistItem,
} from "@/types/metrex";
import { generateUuid } from "@/lib/utils";
import { safeNumber } from "@/lib/accounting";

interface MeTrexDBSchema extends DBSchema {
  accounts: {
    key: string;
    value: Account;
  };
  transactions: {
    key: string;
    value: Transaction;
    indexes: {
      "by-date": string;
      "by-sync-status": SyncStatus;
      "by-account": string;
    };
  };
  categories: {
    key: string;
    value: Category;
  };
  savings: {
    key: string;
    value: Saving;
  };
  savings_contributions: {
    key: string;
    value: SavingsContribution;
    indexes: {
      "by-saving": string;
    };
  };
  wishlist: {
    key: string;
    value: WishlistItem;
  };
  audits: {
    key: string;
    value: AuditRecord;
  };
  audit_logs: {
    key: string;
    value: AuditLog;
  };
  meta: {
    key: string;
    value: { key: string; value: string };
  };
}

const DB_NAME = "metrex-db";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<MeTrexDBSchema>> | null = null;

function getDB(): Promise<IDBPDatabase<MeTrexDBSchema>> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is browser-only"));
  }
  if (!dbPromise) {
    dbPromise = openDB<MeTrexDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("accounts")) {
          db.createObjectStore("accounts", { keyPath: "account_id" });
        }
        if (!db.objectStoreNames.contains("transactions")) {
          const txStore = db.createObjectStore("transactions", {
            keyPath: "transaction_id",
          });
          txStore.createIndex("by-date", "transaction_date");
          txStore.createIndex("by-sync-status", "sync_status");
          txStore.createIndex("by-account", "account_id");
        }
        if (!db.objectStoreNames.contains("categories")) {
          db.createObjectStore("categories", { keyPath: "category_id" });
        }
        if (!db.objectStoreNames.contains("savings")) {
          db.createObjectStore("savings", { keyPath: "saving_id" });
        }
        if (!db.objectStoreNames.contains("savings_contributions")) {
          const contribStore = db.createObjectStore("savings_contributions", {
            keyPath: "contribution_id",
          });
          contribStore.createIndex("by-saving", "saving_id");
        }
        if (!db.objectStoreNames.contains("wishlist")) {
          db.createObjectStore("wishlist", { keyPath: "wishlist_id" });
        }
        if (!db.objectStoreNames.contains("audits")) {
          db.createObjectStore("audits", { keyPath: "audit_id" });
        }
        if (!db.objectStoreNames.contains("audit_logs")) {
          db.createObjectStore("audit_logs", { keyPath: "log_id" });
        }
        if (!db.objectStoreNames.contains("meta")) {
          db.createObjectStore("meta", { keyPath: "key" });
        }
      },
    });
  }
  return dbPromise;
}

export async function ensureSeeded(): Promise<void> {
  const db = await getDB();
  const [accountCount, categoryCount] = await Promise.all([
    db.count("accounts"),
    db.count("categories"),
  ]);

  if (accountCount === 0) {
    const tx = db.transaction("accounts", "readwrite");
    for (const acc of DEFAULT_ACCOUNTS) {
      await tx.store.put(acc);
    }
    await tx.done;
  }

  if (categoryCount === 0) {
    const tx = db.transaction("categories", "readwrite");
    for (const cat of DEFAULT_CATEGORIES) {
      await tx.store.put(cat);
    }
    await tx.done;
  }
}

export async function loadAllData(): Promise<{
  snapshot: MeTrexSnapshot;
  lastSyncedAt: string | null;
}> {
  await ensureSeeded();
  const db = await getDB();

  const [
    accounts,
    transactions,
    categories,
    savings,
    savingsContributions,
    wishlist,
    audits,
    auditLogs,
    lastSyncMeta,
  ] = await Promise.all([
    db.getAll("accounts"),
    db.getAll("transactions"),
    db.getAll("categories"),
    db.getAll("savings"),
    db.getAll("savings_contributions"),
    db.getAll("wishlist"),
    db.getAll("audits"),
    db.getAll("audit_logs"),
    db.get("meta", "last_synced_at"),
  ]);

  transactions.sort((a, b) => {
    const dateDiff = b.transaction_date.localeCompare(a.transaction_date);
    if (dateDiff !== 0) return dateDiff;
    return b.created_at.localeCompare(a.created_at);
  });

  savingsContributions.sort((a, b) => {
    const dateDiff = b.contribution_date.localeCompare(a.contribution_date);
    if (dateDiff !== 0) return dateDiff;
    return b.created_at.localeCompare(a.created_at);
  });

  audits.sort((a, b) => b.audit_date.localeCompare(a.audit_date));
  auditLogs.sort((a, b) => b.event_time.localeCompare(a.event_time));

  return {
    snapshot: {
      accounts,
      transactions,
      categories,
      savings,
      savingsContributions,
      wishlist,
      audits,
      auditLogs,
    },
    lastSyncedAt: lastSyncMeta?.value ?? null,
  };
}

export async function appendAuditLog(
  action: string,
  entityType: string,
  entityId: string,
  details: string
): Promise<AuditLog> {
  const db = await getDB();
  const log: AuditLog = {
    log_id: generateUuid(),
    event_time: new Date().toISOString(),
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    actor: "local-user",
    request_id: generateUuid(),
  };
  await db.put("audit_logs", log);
  return log;
}

export async function putAccount(account: Account): Promise<void> {
  const db = await getDB();
  await db.put("accounts", account);
  await appendAuditLog(
    "UPSERT_ACCOUNT",
    "accounts",
    account.account_id,
    `${account.account_name} (opening=${account.opening_balance})`
  );
}

export async function putTransaction(txRecord: Transaction): Promise<void> {
  const db = await getDB();
  const record: Transaction = {
    ...txRecord,
    sync_status: "pending",
  };
  await db.put("transactions", record);
  await appendAuditLog(
    "UPSERT_TRANSACTION",
    "transactions",
    record.transaction_id,
    `${record.transaction_type} ${record.amount} (${record.account_id})`
  );
}

export async function deleteTransaction(transactionId: string): Promise<void> {
  const db = await getDB();
  await db.delete("transactions", transactionId);
  await appendAuditLog(
    "HARD_DELETE_TRANSACTION",
    "transactions",
    transactionId,
    "Transaksi dihapus permanen"
  );
}

export async function getUnsyncedTransactions(): Promise<Transaction[]> {
  const db = await getDB();
  const all = await db.getAll("transactions");
  return all.filter(
    (t) => t.sync_status === "pending" || t.sync_status === "failed"
  );
}

export async function markTransactionsSyncStatus(
  ids: string[],
  status: SyncStatus
): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDB();
  const tx = db.transaction("transactions", "readwrite");
  for (const id of ids) {
    const existing = await tx.store.get(id);
    if (existing) {
      await tx.store.put({ ...existing, sync_status: status });
    }
  }
  await tx.done;

  if (status === "synced") {
    await db.put("meta", {
      key: "last_synced_at",
      value: new Date().toISOString(),
    });
  }
}

export async function putSaving(saving: Saving): Promise<void> {
  const db = await getDB();
  await db.put("savings", saving);
  await appendAuditLog(
    "UPSERT_SAVING",
    "savings",
    saving.saving_id,
    `${saving.saving_name} (target=${saving.target_amount})`
  );
}

export async function deleteSaving(savingId: string): Promise<void> {
  const db = await getDB();
  const contribs = await db.getAllFromIndex(
    "savings_contributions",
    "by-saving",
    savingId
  );
  const tx = db.transaction(
    ["savings", "savings_contributions"],
    "readwrite"
  );
  await tx.objectStore("savings").delete(savingId);
  for (const c of contribs) {
    await tx.objectStore("savings_contributions").delete(c.contribution_id);
  }
  await tx.done;
  await appendAuditLog(
    "HARD_DELETE_SAVING",
    "savings",
    savingId,
    "Target tabungan dan riwayat kontribusi dihapus permanen"
  );
}

export async function putContribution(
  contrib: SavingsContribution
): Promise<void> {
  const db = await getDB();
  await db.put("savings_contributions", contrib);
  await appendAuditLog(
    "ADD_CONTRIBUTION",
    "savings_contributions",
    contrib.contribution_id,
    `${contrib.contribution_type} ${contrib.amount} -> ${contrib.saving_id}`
  );
}

export async function deleteContribution(contributionId: string): Promise<void> {
  const db = await getDB();
  await db.delete("savings_contributions", contributionId);
  await appendAuditLog(
    "HARD_DELETE_CONTRIBUTION",
    "savings_contributions",
    contributionId,
    "Kontribusi tabungan dihapus permanen"
  );
}

export async function putWishlistItem(item: WishlistItem): Promise<void> {
  const db = await getDB();
  await db.put("wishlist", item);
  await appendAuditLog(
    "UPSERT_WISHLIST",
    "wishlist",
    item.wishlist_id,
    `${item.item_name} (${item.status})`
  );
}

export async function deleteWishlistItem(wishlistId: string): Promise<void> {
  const db = await getDB();
  await db.delete("wishlist", wishlistId);
  await appendAuditLog(
    "HARD_DELETE_WISHLIST",
    "wishlist",
    wishlistId,
    "Item wishlist dihapus permanen"
  );
}

export async function putAuditRecord(record: AuditRecord): Promise<void> {
  const db = await getDB();
  await db.put("audits", record);
  await appendAuditLog(
    "ADD_AUDIT",
    "audits",
    record.audit_id,
    `Audit ${record.account_id}: diff=${record.difference} (${record.audit_method})`
  );
}

export async function deleteAuditRecord(auditId: string): Promise<void> {
  const db = await getDB();
  await db.delete("audits", auditId);
  await appendAuditLog(
    "HARD_DELETE_AUDIT",
    "audits",
    auditId,
    "Catatan audit dihapus permanen"
  );
}

/**
 * Safely merges non-empty remote bootstrap data into IndexedDB.
 * Never overwrites local IndexedDB stores with empty arrays and preserves unsynced local transactions.
 */
export async function mergeRemoteBootstrap(remote: {
  accounts?: Account[];
  transactions?: Transaction[];
  categories?: Category[];
  savings?: Saving[];
  savings_contributions?: SavingsContribution[];
  savingsContributions?: SavingsContribution[];
  wishlist?: WishlistItem[];
  audits?: AuditRecord[];
}): Promise<boolean> {
  if (!remote || typeof remote !== "object") return false;
  const db = await getDB();
  let changed = false;

  if (Array.isArray(remote.accounts) && remote.accounts.length > 0) {
    const tx = db.transaction("accounts", "readwrite");
    for (const acc of remote.accounts) {
      if (!acc?.account_id) continue;
      await tx.store.put({
        ...acc,
        opening_balance: safeNumber(acc.opening_balance),
        current_balance: safeNumber(acc.current_balance),
        currency: "IDR",
        is_active: acc.is_active !== false && String(acc.is_active).toLowerCase() !== "false",
      });
      changed = true;
    }
    await tx.done;
  }

  if (Array.isArray(remote.transactions) && remote.transactions.length > 0) {
    const localTxs = await db.getAll("transactions");
    const unsyncedIds = new Set(
      localTxs
        .filter((t) => t.sync_status === "pending" || t.sync_status === "failed")
        .map((t) => t.transaction_id)
    );
    const tx = db.transaction("transactions", "readwrite");
    for (const item of remote.transactions) {
      if (!item?.transaction_id || unsyncedIds.has(item.transaction_id)) continue;
      await tx.store.put({
        ...item,
        amount: safeNumber(item.amount),
        category_id: item.category_id ?? "",
        description: item.description ?? "",
        to_account_id: item.to_account_id ?? "",
        note: item.note ?? "",
        sync_status: "synced",
      });
      changed = true;
    }
    await tx.done;
  }

  if (Array.isArray(remote.categories) && remote.categories.length > 0) {
    const tx = db.transaction("categories", "readwrite");
    for (const cat of remote.categories) {
      if (!cat?.category_id) continue;
      await tx.store.put({
        ...cat,
        is_active: cat.is_active !== false && String(cat.is_active).toLowerCase() !== "false",
      });
      changed = true;
    }
    await tx.done;
  }

  if (Array.isArray(remote.savings) && remote.savings.length > 0) {
    const tx = db.transaction("savings", "readwrite");
    for (const s of remote.savings) {
      if (!s?.saving_id) continue;
      await tx.store.put({
        ...s,
        target_amount: safeNumber(s.target_amount),
        current_amount: safeNumber(s.current_amount),
        progress: safeNumber(s.progress),
        note: s.note ?? "",
      });
      changed = true;
    }
    await tx.done;
  }

  const contribs = remote.savings_contributions ?? remote.savingsContributions;
  if (Array.isArray(contribs) && contribs.length > 0) {
    const tx = db.transaction("savings_contributions", "readwrite");
    for (const c of contribs) {
      if (!c?.contribution_id) continue;
      await tx.store.put({
        ...c,
        amount: safeNumber(c.amount),
        note: c.note ?? "",
      });
      changed = true;
    }
    await tx.done;
  }

  if (Array.isArray(remote.wishlist) && remote.wishlist.length > 0) {
    const tx = db.transaction("wishlist", "readwrite");
    for (const w of remote.wishlist) {
      if (!w?.wishlist_id) continue;
      await tx.store.put({
        ...w,
        estimated_price: safeNumber(w.estimated_price),
        linked_saving_id: w.linked_saving_id ?? "",
        url: w.url ?? "",
        note: w.note ?? "",
      });
      changed = true;
    }
    await tx.done;
  }

  if (Array.isArray(remote.audits) && remote.audits.length > 0) {
    const tx = db.transaction("audits", "readwrite");
    for (const a of remote.audits) {
      if (!a?.audit_id) continue;
      await tx.store.put({
        ...a,
        system_balance: safeNumber(a.system_balance),
        actual_balance: safeNumber(a.actual_balance),
        difference: safeNumber(a.difference),
        note: a.note ?? "",
      });
      changed = true;
    }
    await tx.done;
  }

  return changed;
}
