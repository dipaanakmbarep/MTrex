import type {
  Account,
  Saving,
  SavingsContribution,
  Transaction,
} from "@/types/metrex";

/**
 * Safely converts unknown values (null, undefined, "", NaN, numeric strings) to a finite number (fallback 0).
 */
export function safeNumber(val: unknown): number {
  if (val === null || val === undefined || val === "") return 0;
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Current Balance = Opening Balance + Income + Incoming Transfer - Expense - Outgoing Transfer + Adjustment
 */
export function computeAccountBalance(
  account: Account,
  transactions: readonly Transaction[]
): number {
  let balance = safeNumber(account.opening_balance);

  for (const tx of transactions) {
    const amount = safeNumber(tx.amount);
    if (tx.account_id === account.account_id) {
      switch (tx.transaction_type) {
        case "INCOME":
          balance += amount;
          break;
        case "EXPENSE":
        case "TRANSFER":
          balance -= amount;
          break;
        case "ADJUSTMENT":
          balance += amount;
          break;
      }
    }
    if (
      tx.transaction_type === "TRANSFER" &&
      tx.to_account_id === account.account_id
    ) {
      balance += amount;
    }
  }

  return safeNumber(balance);
}

export function computeAllAccounts(
  accounts: readonly Account[],
  transactions: readonly Transaction[]
): Account[] {
  return accounts.map((acc) => ({
    ...acc,
    opening_balance: safeNumber(acc.opening_balance),
    current_balance: computeAccountBalance(acc, transactions),
  }));
}

export const calculateAccountBalances = computeAllAccounts;

/**
 * Total Assets = sum of active account balances ONLY.
 * Savings and Wishlist are allocations/plans and MUST NOT be added here.
 */
export function computeTotalAssets(accounts: readonly Account[]): number {
  let total = 0;
  for (const acc of accounts) {
    if (acc.is_active !== false) {
      total += safeNumber(acc.current_balance);
    }
  }
  return safeNumber(total);
}

export const calculateTotalAssets = computeTotalAssets;

/**
 * Period Income & Expense summary.
 * TRANSFER and ADJUSTMENT are strictly excluded from Income/Expense totals.
 */
export function computePeriodSummary(
  transactions: readonly Transaction[],
  monthPrefix?: string
): { income: number; expense: number; net: number } {
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    if (monthPrefix && !tx.transaction_date.startsWith(monthPrefix)) {
      continue;
    }
    const amount = safeNumber(tx.amount);
    if (tx.transaction_type === "INCOME") {
      income += amount;
    } else if (tx.transaction_type === "EXPENSE") {
      expense += amount;
    }
  }

  return { income, expense, net: income - expense };
}

export function computeSavingCurrentAmount(
  savingId: string,
  contributions: readonly SavingsContribution[]
): number {
  let total = 0;
  for (const item of contributions) {
    if (item.saving_id !== savingId) continue;
    const amount = safeNumber(item.amount);
    if (item.contribution_type === "DEPOSIT") {
      total += amount;
    } else if (item.contribution_type === "WITHDRAWAL") {
      total -= amount;
    }
  }
  return Math.max(0, safeNumber(total));
}

/**
 * Progress bar value is capped at 100%, while actual current_amount remains exact.
 */
export function computeSavingProgress(
  targetAmount: number,
  currentAmount: number
): number {
  const safeTarget = safeNumber(targetAmount);
  const safeCurrent = safeNumber(currentAmount);
  if (safeTarget <= 0 || safeCurrent <= 0) return 0;
  return Math.min(100, Math.round((safeCurrent / safeTarget) * 10000) / 100);
}

export function computeAllSavings(
  savings: readonly Saving[],
  contributions: readonly SavingsContribution[]
): Saving[] {
  return savings.map((saving) => {
    const target = safeNumber(saving.target_amount);
    const current = computeSavingCurrentAmount(saving.saving_id, contributions);
    const progress = computeSavingProgress(target, current);
    return {
      ...saving,
      target_amount: target,
      current_amount: current,
      progress,
    };
  });
}

/**
 * Audit Difference = Actual Balance - System Balance
 */
export function computeAuditDifference(
  systemBalance: number,
  actualBalance: number
): number {
  return safeNumber(actualBalance) - safeNumber(systemBalance);
}

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatIDR(amount: number): string {
  return idrFormatter.format(safeNumber(amount));
}

export function formatCompactIDR(amount: number): string {
  const safe = safeNumber(amount);
  const abs = Math.abs(safe);
  const sign = safe < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(/\.0$/, "")}Jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${(abs / 1_000).toFixed(0)}Rb`;
  }
  return formatIDR(safe);
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function currentMonthPrefix(): string {
  return todayISO().slice(0, 7);
}
