import writeXlsxFile, { type Row, type SheetData } from "write-excel-file";
import { todayISO } from "@/lib/accounting";
import type { Account, Category, MeTrexSnapshot, Transaction } from "@/types/metrex";

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBackupJSON(snapshot: MeTrexSnapshot): void {
  const payload = {
    app: "MeTrex",
    exported_at: new Date().toISOString(),
    ...snapshot,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  triggerDownload(blob, `metrex-backup-${todayISO()}.json`);
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportBackupCSV(
  transactions: readonly Transaction[],
  accounts: readonly Account[],
  categories: readonly Category[]
): void {
  const accMap = new Map(accounts.map((a) => [a.account_id, a.account_name]));
  const catMap = new Map(categories.map((c) => [c.category_id, c.category_name]));

  const headers = [
    "transaction_id",
    "transaction_date",
    "transaction_type",
    "account_id",
    "account_name",
    "amount",
    "category_id",
    "category_name",
    "description",
    "to_account_id",
    "to_account_name",
    "note",
    "created_at",
    "sync_status",
  ];

  const lines = [headers.join(",")];
  for (const tx of transactions) {
    const row = [
      tx.transaction_id,
      tx.transaction_date,
      tx.transaction_type,
      tx.account_id,
      accMap.get(tx.account_id) ?? "",
      tx.amount,
      tx.category_id,
      catMap.get(tx.category_id) ?? "",
      tx.description,
      tx.to_account_id,
      tx.to_account_id ? accMap.get(tx.to_account_id) ?? "" : "",
      tx.note,
      tx.created_at,
      tx.sync_status,
    ].map(escapeCsvCell);
    lines.push(row.join(","));
  }

  // UTF-8 BOM for clean Excel opening
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  triggerDownload(blob, `metrex-transactions-${todayISO()}.csv`);
}

function toHeaderRow(headers: readonly string[]): Row {
  return headers.map((h) => ({
    value: h,
    type: String,
    fontWeight: "bold",
  }));
}

function toTypedCell(val: string | number | boolean) {
  if (typeof val === "number") {
    return { value: Number.isFinite(val) ? val : 0, type: Number };
  }
  if (typeof val === "boolean") {
    return { value: val, type: Boolean };
  }
  return { value: String(val ?? ""), type: String };
}

function buildSheet<T extends object>(
  headers: readonly (keyof T & string)[],
  items: readonly T[]
): SheetData {
  const rows: SheetData = [toHeaderRow(headers)];
  for (const item of items) {
    rows.push(headers.map((h) => toTypedCell(item[h] as string | number | boolean)));
  }
  return rows;
}

export async function exportBackupXLSX(snapshot: MeTrexSnapshot): Promise<void> {
  const sheets = [
    "Accounts",
    "Transactions",
    "Categories",
    "Savings",
    "SavingsContributions",
    "Wishlist",
    "Audit",
    "AuditLogs",
  ];

  const data: SheetData[] = [
    buildSheet(
      ["account_id", "account_name", "opening_balance", "current_balance", "currency", "is_active"],
      snapshot.accounts
    ),
    buildSheet(
      [
        "transaction_id",
        "transaction_date",
        "transaction_type",
        "account_id",
        "amount",
        "category_id",
        "description",
        "to_account_id",
        "note",
        "created_at",
        "sync_status",
      ],
      snapshot.transactions
    ),
    buildSheet(
      ["category_id", "category_name", "category_type", "is_active"],
      snapshot.categories
    ),
    buildSheet(
      ["saving_id", "saving_name", "target_amount", "current_amount", "progress", "status", "note"],
      snapshot.savings
    ),
    buildSheet(
      [
        "contribution_id",
        "saving_id",
        "contribution_date",
        "amount",
        "contribution_type",
        "source_account_id",
        "note",
        "created_at",
      ],
      snapshot.savingsContributions
    ),
    buildSheet(
      [
        "wishlist_id",
        "item_name",
        "estimated_price",
        "priority",
        "status",
        "linked_saving_id",
        "url",
        "note",
      ],
      snapshot.wishlist
    ),
    buildSheet(
      [
        "audit_id",
        "audit_date",
        "account_id",
        "system_balance",
        "actual_balance",
        "difference",
        "note",
        "audit_method",
      ],
      snapshot.audits
    ),
    buildSheet(
      ["log_id", "event_time", "action", "entity_type", "entity_id", "details", "actor", "request_id"],
      snapshot.auditLogs
    ),
  ];

  await writeXlsxFile(data, {
    sheets,
    fileName: `MTrex-Backup-${todayISO()}.xlsx`,
  });
}
