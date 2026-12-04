export type CurrencyCode = "IDR";

export interface Account {
  account_id: string;
  account_name: string;
  opening_balance: number;
  current_balance: number;
  currency: CurrencyCode;
  is_active: boolean;
}

export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER" | "ADJUSTMENT";
export type SyncStatus = "pending" | "synced" | "failed";

export interface Transaction {
  transaction_id: string;
  transaction_date: string; // YYYY-MM-DD
  transaction_type: TransactionType;
  account_id: string;
  amount: number;
  category_id: string;
  description: string;
  to_account_id: string;
  note: string;
  created_at: string;
  sync_status: SyncStatus;
}

export type CategoryType = "INCOME" | "EXPENSE";

export interface Category {
  category_id: string;
  category_name: string;
  category_type: CategoryType;
  is_active: boolean;
}

export type SavingStatus = "ACTIVE" | "COMPLETED" | "PAUSED";

export interface Saving {
  saving_id: string;
  saving_name: string;
  target_amount: number;
  current_amount: number;
  progress: number;
  status: SavingStatus;
  note: string;
}

export type ContributionType = "DEPOSIT" | "WITHDRAWAL";

export interface SavingsContribution {
  contribution_id: string;
  saving_id: string;
  contribution_date: string;
  amount: number;
  contribution_type: ContributionType;
  source_account_id: string;
  note: string;
  created_at: string;
}

export type WishlistPriority = "LOW" | "MEDIUM" | "HIGH";
export type WishlistStatus = "PLANNING" | "SAVING" | "PURCHASED" | "CANCELLED";

export interface WishlistItem {
  wishlist_id: string;
  item_name: string;
  estimated_price: number;
  priority: WishlistPriority;
  status: WishlistStatus;
  linked_saving_id: string;
  url: string;
  note: string;
}

export type AuditMethod = "MANUAL" | "ADJUSTMENT";

export interface AuditRecord {
  audit_id: string;
  audit_date: string;
  account_id: string;
  system_balance: number;
  actual_balance: number;
  difference: number;
  note: string;
  audit_method: AuditMethod;
}

export interface AuditLog {
  log_id: string;
  event_time: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  actor: string;
  request_id: string;
}

export interface MeTrexSnapshot {
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  savings: Saving[];
  savingsContributions: SavingsContribution[];
  wishlist: WishlistItem[];
  audits: AuditRecord[];
  auditLogs: AuditLog[];
}

export const DEFAULT_ACCOUNTS: Account[] = [
  {
    account_id: "ACC-CASH",
    account_name: "Cash",
    opening_balance: 0,
    current_balance: 0,
    currency: "IDR",
    is_active: true,
  },
  {
    account_id: "ACC-KROM",
    account_name: "KromBank",
    opening_balance: 0,
    current_balance: 0,
    currency: "IDR",
    is_active: true,
  },
  {
    account_id: "ACC-SEA",
    account_name: "SeaBank",
    opening_balance: 0,
    current_balance: 0,
    currency: "IDR",
    is_active: true,
  },
];

export const DEFAULT_CATEGORIES: Category[] = [
  { category_id: "CAT-INC-GAJI", category_name: "Gaji", category_type: "INCOME", is_active: true },
  { category_id: "CAT-INC-FREELANCE", category_name: "Freelance", category_type: "INCOME", is_active: true },
  { category_id: "CAT-INC-LAIN", category_name: "Pemasukan lain", category_type: "INCOME", is_active: true },
  { category_id: "CAT-EXP-MAKAN", category_name: "Makan & minum", category_type: "EXPENSE", is_active: true },
  { category_id: "CAT-EXP-TRANS", category_name: "Transportasi", category_type: "EXPENSE", is_active: true },
  { category_id: "CAT-EXP-TAGIHAN", category_name: "Tagihan", category_type: "EXPENSE", is_active: true },
  { category_id: "CAT-EXP-BELANJA", category_name: "Belanja", category_type: "EXPENSE", is_active: true },
  { category_id: "CAT-EXP-SEHAT", category_name: "Kesehatan", category_type: "EXPENSE", is_active: true },
  { category_id: "CAT-EXP-HIBURAN", category_name: "Hiburan", category_type: "EXPENSE", is_active: true },
  { category_id: "CAT-EXP-LAIN", category_name: "Lainnya", category_type: "EXPENSE", is_active: true },
];
