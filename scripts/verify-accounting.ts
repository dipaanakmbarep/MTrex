import assert from "node:assert/strict";
import {
  computeAllAccounts,
  computeAuditDifference,
  computePeriodSummary,
  computeSavingCurrentAmount,
  computeSavingProgress,
  computeTotalAssets,
} from "../src/lib/accounting";
import {
  DEFAULT_ACCOUNTS,
  type Account,
  type Saving,
  type SavingsContribution,
  type Transaction,
} from "../src/types/metrex";

// 1. Balance formula: Opening + Income + Incoming Transfer - Expense - Outgoing Transfer + Adjustment
const accounts: Account[] = DEFAULT_ACCOUNTS.map((a) => {
  if (a.account_id === "ACC-CASH") return { ...a, opening_balance: 500_000 };
  if (a.account_id === "ACC-KROM") return { ...a, opening_balance: 1_000_000 };
  return { ...a, opening_balance: 2_000_000 };
});

const transactions: Transaction[] = [
  {
    transaction_id: "00000000-0000-4000-8000-000000000001",
    transaction_date: "2026-12-01",
    transaction_type: "INCOME",
    account_id: "ACC-KROM",
    amount: 3_000_000,
    category_id: "CAT-INC-GAJI",
    description: "Gaji",
    to_account_id: "",
    note: "",
    created_at: "2026-12-01T08:00:00Z",
    sync_status: "synced",
  },
  {
    transaction_id: "00000000-0000-4000-8000-000000000002",
    transaction_date: "2026-12-02",
    transaction_type: "EXPENSE",
    account_id: "ACC-CASH",
    amount: 150_000,
    category_id: "CAT-EXP-MAKAN",
    description: "Makan",
    to_account_id: "",
    note: "",
    created_at: "2026-12-02T12:00:00Z",
    sync_status: "pending",
  },
  {
    transaction_id: "00000000-0000-4000-8000-000000000003",
    transaction_date: "2026-12-03",
    transaction_type: "TRANSFER",
    account_id: "ACC-KROM",
    amount: 750_000,
    category_id: "",
    description: "Top up SeaBank",
    to_account_id: "ACC-SEA",
    note: "",
    created_at: "2026-12-03T10:00:00Z",
    sync_status: "pending",
  },
  {
    transaction_id: "00000000-0000-4000-8000-000000000004",
    transaction_date: "2026-12-04",
    transaction_type: "ADJUSTMENT",
    account_id: "ACC-SEA",
    amount: -50_000,
    category_id: "",
    description: "Koreksi admin",
    to_account_id: "",
    note: "",
    created_at: "2026-12-04T09:00:00Z",
    sync_status: "pending",
  },
];

const computedAccounts = computeAllAccounts(accounts, transactions);
const cash = computedAccounts.find((a) => a.account_id === "ACC-CASH")!;
const krom = computedAccounts.find((a) => a.account_id === "ACC-KROM")!;
const sea = computedAccounts.find((a) => a.account_id === "ACC-SEA")!;

assert.equal(cash.current_balance, 350_000); // 500k - 150k
assert.equal(krom.current_balance, 3_250_000); // 1M + 3M - 750k
assert.equal(sea.current_balance, 2_700_000); // 2M + 750k - 50k

// 2. Total Assets = Cash + KromBank + SeaBank; TRANSFER invariant & Savings/Wishlist excluded
const totalAssets = computeTotalAssets(computedAccounts);
assert.equal(totalAssets, 6_300_000);

// 3. Period Summary ignores TRANSFER and ADJUSTMENT
const summary = computePeriodSummary(transactions, "2026-12");
assert.equal(summary.income, 3_000_000);
assert.equal(summary.expense, 150_000);
assert.equal(summary.net, 2_850_000);

// 4. Savings Progress capped at 100%, actual current_amount preserved
const saving: Saving = {
  saving_id: "SAV-1",
  saving_name: "Dana Darurat",
  target_amount: 1_000_000,
  current_amount: 0,
  progress: 0,
  status: "ACTIVE",
  note: "",
};
const contributions: SavingsContribution[] = [
  {
    contribution_id: "C-1",
    saving_id: "SAV-1",
    contribution_date: "2026-12-01",
    amount: 1_500_000,
    contribution_type: "DEPOSIT",
    source_account_id: "ACC-KROM",
    note: "",
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    contribution_id: "C-2",
    saving_id: "SAV-1",
    contribution_date: "2026-12-02",
    amount: 200_000,
    contribution_type: "WITHDRAWAL",
    source_account_id: "ACC-KROM",
    note: "",
    created_at: "2026-12-02T00:00:00Z",
  },
];
const currentSaved = computeSavingCurrentAmount(saving.saving_id, contributions);
assert.equal(currentSaved, 1_300_000);
assert.equal(computeSavingProgress(saving.target_amount, currentSaved), 100);

// 5. Audit Difference = Actual - System
assert.equal(computeAuditDifference(1_000_000, 1_050_000), 50_000);
assert.equal(computeAuditDifference(1_000_000, 920_000), -80_000);

// 6. Regression test: Cash=500000, KromBank=""/null/undefined/NaN, SeaBank=250000 => Total Assets = 750000
for (const emptyVal of ["", null, undefined, Number.NaN] as unknown[]) {
  const mixedAccounts: Account[] = [
    {
      account_id: "ACC-CASH",
      account_name: "Cash",
      opening_balance: "500000" as unknown as number,
      current_balance: 0,
      currency: "IDR",
      is_active: true,
    },
    {
      account_id: "ACC-KROM",
      account_name: "KromBank",
      opening_balance: emptyVal as number,
      current_balance: emptyVal as number,
      currency: "IDR",
      is_active: true,
    },
    {
      account_id: "ACC-SEA",
      account_name: "SeaBank",
      opening_balance: 250_000,
      current_balance: 0,
      currency: "IDR",
      is_active: true,
    },
  ];
  const computedMixed = computeAllAccounts(mixedAccounts, []);
  assert.equal(computeTotalAssets(computedMixed), 750_000);
}

console.log("All MeTrex accounting assertions passed!");
