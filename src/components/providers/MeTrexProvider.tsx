"use client";

import * as React from "react";
import {
  computeAllAccounts,
  computeAllSavings,
  computeAuditDifference,
  computePeriodSummary,
  computeTotalAssets,
  currentMonthPrefix,
} from "@/lib/accounting";
import {
  deleteAuditRecord,
  deleteContribution,
  deleteSaving,
  deleteTransaction,
  deleteWishlistItem,
  loadAllData,
  mergeRemoteBootstrap,
  putAccount,
  putAuditRecord,
  putContribution,
  putSaving,
  putTransaction,
  putWishlistItem,
} from "@/lib/db";
import { METREX_ERRORS } from "@/lib/errors";
import {
  AccountUpdateSchema,
  AuditRecordSchema,
  SavingSchema,
  SavingsContributionSchema,
  TransactionSchema,
  WishlistSchema,
} from "@/lib/schemas";
import {
  checkServerHealth,
  deleteTransactionOnServer,
  pullBootstrapFromServer,
  syncEntityToServer,
  syncPendingTransactions,
} from "@/lib/sync";
import { generateUuid } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type {
  Account,
  AuditLog,
  AuditMethod,
  AuditRecord,
  Category,
  ContributionType,
  MeTrexSnapshot,
  Saving,
  SavingsContribution,
  Transaction,
  WishlistItem,
} from "@/types/metrex";

interface MeTrexContextValue {
  isHydrated: boolean;
  isOnline: boolean;
  isSyncing: boolean;
  gasConfigured: boolean;
  lastSyncedAt: string | null;
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  savings: Saving[];
  savingsContributions: SavingsContribution[];
  wishlist: WishlistItem[];
  audits: AuditRecord[];
  auditLogs: AuditLog[];
  totalAssets: number;
  monthlySummary: { income: number; expense: number; net: number };
  allTimeSummary: { income: number; expense: number; net: number };
  pendingCount: number;
  failedCount: number;
  snapshot: MeTrexSnapshot;
  syncNow: (silent?: boolean) => Promise<void>;
  saveTransaction: (
    tx: Omit<Transaction, "created_at" | "sync_status"> & {
      created_at?: string;
    }
  ) => Promise<boolean>;
  removeTransaction: (transactionId: string) => Promise<void>;
  updateOpeningBalance: (
    accountId: string,
    openingBalance: number
  ) => Promise<boolean>;
  saveSaving: (saving: Saving) => Promise<boolean>;
  removeSaving: (savingId: string) => Promise<void>;
  addContribution: (input: {
    saving_id: string;
    contribution_date: string;
    amount: number;
    contribution_type: ContributionType;
    source_account_id: string;
    note: string;
  }) => Promise<boolean>;
  removeContribution: (contributionId: string) => Promise<void>;
  saveWishlistItem: (item: WishlistItem) => Promise<boolean>;
  removeWishlistItem: (wishlistId: string) => Promise<void>;
  submitAudit: (input: {
    audit_date: string;
    account_id: string;
    actual_balance: number;
    note: string;
    audit_method: AuditMethod;
  }) => Promise<boolean>;
  removeAudit: (auditId: string) => Promise<void>;
}

const MeTrexContext = React.createContext<MeTrexContextValue | null>(null);

const emptySnapshot: MeTrexSnapshot = {
  accounts: [],
  transactions: [],
  categories: [],
  savings: [],
  savingsContributions: [],
  wishlist: [],
  audits: [],
  auditLogs: [],
};

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

function getOnlineServerSnapshot() {
  return true;
}

export function MeTrexProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const isOnline = React.useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );
  const [isHydrated, setIsHydrated] = React.useState(false);
  const [isSyncing, setIsSyncing] = React.useState(false);
  const isSyncingRef = React.useRef(false);
  const [gasConfigured, setGasConfigured] = React.useState(false);
  const [lastSyncedAt, setLastSyncedAt] = React.useState<string | null>(null);
  const [rawSnapshot, setRawSnapshot] =
    React.useState<MeTrexSnapshot>(emptySnapshot);

  const reloadLocal = React.useCallback(async () => {
    const { snapshot, lastSyncedAt: synced } = await loadAllData();
    setRawSnapshot(snapshot);
    setLastSyncedAt(synced);
  }, []);

  const syncNow = React.useCallback(
    async (silent = false) => {
      if (isSyncingRef.current) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!silent) showToast(METREX_ERRORS.OFFLINE, "info");
        return;
      }

      isSyncingRef.current = true;
      setIsSyncing(true);
      try {
        const outcome = await syncPendingTransactions();
        await reloadLocal();

        if (outcome.mode === "local-only") {
          setGasConfigured(false);
          if (!silent) {
            showToast(
              "Mode lokal aktif. Data aman tersimpan di perangkat.",
              "info"
            );
          }
          return;
        }

        if (outcome.ok) {
          if (outcome.syncedCount > 0 && !silent) {
            showToast(
              `${outcome.syncedCount} transaksi berhasil disinkronkan.`,
              "success"
            );
          } else if (outcome.mode === "empty" && !silent) {
            showToast("Semua data sudah sinkron.", "success");
          }
        } else if (!silent) {
          showToast(outcome.message || METREX_ERRORS.SYNC_FAILED, "error", {
            actionLabel: "Coba Lagi",
            onAction: () => {
              void syncNow(false);
            },
          });
        }
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
      }
    },
    [reloadLocal, showToast]
  );

  React.useEffect(() => {
    let active = true;

    (async () => {
      // 1. Hydrate immediately from IndexedDB so refresh/navigation never resets to 0
      try {
        await reloadLocal();
      } finally {
        if (active) setIsHydrated(true);
      }

      // 2. Background health check & safe bootstrap pull (never wipes local data)
      const health = await checkServerHealth();
      if (!active) return;
      setGasConfigured(health.gasConfigured);

      if (health.gasConfigured) {
        const remote = await pullBootstrapFromServer();
        if (active && remote.ok && remote.data) {
          const merged = await mergeRemoteBootstrap(remote.data);
          if (active && merged) {
            await reloadLocal();
          }
        }
      }
    })();

    const handleOnline = () => {
      void checkServerHealth().then((h) => setGasConfigured(h.gasConfigured));
      void syncNow(true);
    };

    const handleOffline = () => {
      showToast(METREX_ERRORS.OFFLINE, "info");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      active = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [reloadLocal, showToast, syncNow]);

  const accounts = React.useMemo(
    () => computeAllAccounts(rawSnapshot.accounts, rawSnapshot.transactions),
    [rawSnapshot.accounts, rawSnapshot.transactions]
  );

  const savings = React.useMemo(
    () =>
      computeAllSavings(rawSnapshot.savings, rawSnapshot.savingsContributions),
    [rawSnapshot.savings, rawSnapshot.savingsContributions]
  );

  const totalAssets = React.useMemo(
    () => computeTotalAssets(accounts),
    [accounts]
  );

  const monthKey = currentMonthPrefix();
  const monthlySummary = React.useMemo(
    () => computePeriodSummary(rawSnapshot.transactions, monthKey),
    [rawSnapshot.transactions, monthKey]
  );

  const allTimeSummary = React.useMemo(
    () => computePeriodSummary(rawSnapshot.transactions),
    [rawSnapshot.transactions]
  );

  const { pendingCount, failedCount } = React.useMemo(() => {
    let pending = 0;
    let failed = 0;
    for (const tx of rawSnapshot.transactions) {
      if (tx.sync_status === "pending") pending += 1;
      else if (tx.sync_status === "failed") failed += 1;
    }
    return { pendingCount: pending, failedCount: failed };
  }, [rawSnapshot.transactions]);

  const snapshot = React.useMemo<MeTrexSnapshot>(
    () => ({
      ...rawSnapshot,
      accounts,
      savings,
    }),
    [rawSnapshot, accounts, savings]
  );

  const saveTransaction = React.useCallback(
    async (
      input: Omit<Transaction, "created_at" | "sync_status"> & {
        created_at?: string;
      }
    ): Promise<boolean> => {
      const candidate: Transaction = {
        ...input,
        created_at: input.created_at || new Date().toISOString(),
        sync_status: "pending",
      };

      const parsed = TransactionSchema.safeParse(candidate);
      if (!parsed.success) {
        showToast(
          parsed.error.issues[0]?.message || METREX_ERRORS.EMPTY_AMOUNT,
          "error"
        );
        return false;
      }

      // Check sufficient balance on EXPENSE or TRANSFER (ignoring old self if editing)
      const tx = parsed.data;
      if (tx.transaction_type === "EXPENSE" || tx.transaction_type === "TRANSFER") {
        const remainingTransactions = rawSnapshot.transactions.filter(
          (t) => t.transaction_id !== tx.transaction_id
        );
        const targetAcc = rawSnapshot.accounts.find(
          (a) => a.account_id === tx.account_id
        );
        if (targetAcc) {
          const updated = computeAllAccounts([targetAcc], remainingTransactions)[0];
          if (updated && updated.current_balance < tx.amount) {
            showToast(METREX_ERRORS.INSUFFICIENT_BALANCE, "error");
            return false;
          }
        }
      }

      await putTransaction(tx);
      await reloadLocal();

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        showToast(METREX_ERRORS.OFFLINE, "info");
      } else {
        showToast("Transaksi tersimpan di perangkat.", "success");
        if (gasConfigured) {
          void syncPendingTransactions().then(async (outcome) => {
            await reloadLocal();
            if (!outcome.ok && outcome.mode === "error") {
              showToast(outcome.message || METREX_ERRORS.SYNC_FAILED, "error", {
                actionLabel: "Coba Lagi",
                onAction: () => {
                  void syncNow(false);
                },
              });
            }
          });
        }
      }
      return true;
    },
    [
      gasConfigured,
      rawSnapshot.accounts,
      rawSnapshot.transactions,
      reloadLocal,
      showToast,
      syncNow,
    ]
  );

  const removeTransaction = React.useCallback(
    async (transactionId: string) => {
      await deleteTransaction(transactionId);
      await reloadLocal();
      showToast("Transaksi dihapus permanen.", "success");
      if (gasConfigured) {
        void deleteTransactionOnServer(transactionId).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
    },
    [gasConfigured, reloadLocal, showToast]
  );

  const updateOpeningBalance = React.useCallback(
    async (accountId: string, openingBalance: number): Promise<boolean> => {
      const existing = rawSnapshot.accounts.find(
        (a) => a.account_id === accountId
      );
      if (!existing) return false;

      const nextAccount: Account = {
        ...existing,
        opening_balance: openingBalance,
      };
      const parsed = AccountUpdateSchema.safeParse(nextAccount);
      if (!parsed.success) {
        showToast("Saldo awal tidak valid (minimal 0).", "error");
        return false;
      }

      await putAccount(parsed.data as Account);
      await reloadLocal();
      showToast(`Saldo awal ${existing.account_name} diperbarui.`, "success");
      if (gasConfigured) {
        void syncEntityToServer(
          "accounts",
          "update",
          accountId,
          parsed.data as Record<string, unknown>
        ).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
      return true;
    },
    [gasConfigured, rawSnapshot.accounts, reloadLocal, showToast]
  );

  const saveSaving = React.useCallback(
    async (saving: Saving): Promise<boolean> => {
      const parsed = SavingSchema.safeParse(saving);
      if (!parsed.success) {
        showToast(
          parsed.error.issues[0]?.message || METREX_ERRORS.EMPTY_AMOUNT,
          "error"
        );
        return false;
      }
      const isUpdate = rawSnapshot.savings.some(
        (s) => s.saving_id === parsed.data.saving_id
      );
      await putSaving(parsed.data);
      await reloadLocal();
      showToast("Target tabungan tersimpan.", "success");
      if (gasConfigured) {
        void syncEntityToServer(
          "savings",
          isUpdate ? "update" : "create",
          parsed.data.saving_id,
          parsed.data as unknown as Record<string, unknown>
        ).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
      return true;
    },
    [gasConfigured, rawSnapshot.savings, reloadLocal, showToast]
  );

  const removeSaving = React.useCallback(
    async (savingId: string) => {
      await deleteSaving(savingId);
      await reloadLocal();
      showToast("Target tabungan dihapus permanen.", "success");
      if (gasConfigured) {
        void syncEntityToServer("savings", "delete", savingId).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
    },
    [gasConfigured, reloadLocal, showToast]
  );

  const addContribution = React.useCallback(
    async (input: {
      saving_id: string;
      contribution_date: string;
      amount: number;
      contribution_type: ContributionType;
      source_account_id: string;
      note: string;
    }): Promise<boolean> => {
      const record: SavingsContribution = {
        contribution_id: generateUuid(),
        ...input,
        created_at: new Date().toISOString(),
      };
      const parsed = SavingsContributionSchema.safeParse(record);
      if (!parsed.success) {
        showToast(
          parsed.error.issues[0]?.message || METREX_ERRORS.EMPTY_AMOUNT,
          "error"
        );
        return false;
      }

      const targetSaving = savings.find((s) => s.saving_id === input.saving_id);
      if (
        input.contribution_type === "WITHDRAWAL" &&
        targetSaving &&
        input.amount > targetSaving.current_amount
      ) {
        showToast("Nominal penarikan melebihi dana terkumpul.", "error");
        return false;
      }

      await putContribution(parsed.data);

      // Update saving status if completed automatically on deposit
      if (targetSaving) {
        const nextCurrent =
          input.contribution_type === "DEPOSIT"
            ? targetSaving.current_amount + input.amount
            : Math.max(0, targetSaving.current_amount - input.amount);
        if (
          nextCurrent >= targetSaving.target_amount &&
          targetSaving.status === "ACTIVE"
        ) {
          await putSaving({ ...targetSaving, status: "COMPLETED" });
        }
      }

      await reloadLocal();
      showToast("Kontribusi tabungan dicatat.", "success");
      if (gasConfigured) {
        void syncEntityToServer(
          "savings_contributions",
          "create",
          parsed.data.contribution_id,
          parsed.data as unknown as Record<string, unknown>
        ).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
      return true;
    },
    [gasConfigured, reloadLocal, savings, showToast]
  );

  const removeContribution = React.useCallback(
    async (contributionId: string) => {
      await deleteContribution(contributionId);
      await reloadLocal();
      showToast("Riwayat kontribusi dihapus permanen.", "success");
      if (gasConfigured) {
        void syncEntityToServer(
          "savings_contributions",
          "delete",
          contributionId
        ).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
    },
    [gasConfigured, reloadLocal, showToast]
  );

  const saveWishlistItem = React.useCallback(
    async (item: WishlistItem): Promise<boolean> => {
      const parsed = WishlistSchema.safeParse(item);
      if (!parsed.success) {
        showToast(
          parsed.error.issues[0]?.message || METREX_ERRORS.EMPTY_AMOUNT,
          "error"
        );
        return false;
      }
      const isUpdate = rawSnapshot.wishlist.some(
        (w) => w.wishlist_id === parsed.data.wishlist_id
      );
      await putWishlistItem(parsed.data);
      await reloadLocal();
      showToast("Wishlist tersimpan.", "success");
      if (gasConfigured) {
        void syncEntityToServer(
          "wishlist",
          isUpdate ? "update" : "create",
          parsed.data.wishlist_id,
          parsed.data as unknown as Record<string, unknown>
        ).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
      return true;
    },
    [gasConfigured, rawSnapshot.wishlist, reloadLocal, showToast]
  );

  const removeWishlistItem = React.useCallback(
    async (wishlistId: string) => {
      await deleteWishlistItem(wishlistId);
      await reloadLocal();
      showToast("Item wishlist dihapus permanen.", "success");
      if (gasConfigured) {
        void syncEntityToServer("wishlist", "delete", wishlistId).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
    },
    [gasConfigured, reloadLocal, showToast]
  );

  const submitAudit = React.useCallback(
    async (input: {
      audit_date: string;
      account_id: string;
      actual_balance: number;
      note: string;
      audit_method: AuditMethod;
    }): Promise<boolean> => {
      const account = accounts.find((a) => a.account_id === input.account_id);
      if (!account) {
        showToast("Akun tidak ditemukan.", "error");
        return false;
      }

      const systemBalance = account.current_balance;
      const difference = computeAuditDifference(
        systemBalance,
        input.actual_balance
      );

      const record: AuditRecord = {
        audit_id: generateUuid(),
        audit_date: input.audit_date,
        account_id: input.account_id,
        system_balance: systemBalance,
        actual_balance: input.actual_balance,
        difference,
        note: input.note.trim(),
        audit_method: input.audit_method,
      };

      const parsed = AuditRecordSchema.safeParse(record);
      if (!parsed.success) {
        showToast(
          parsed.error.issues[0]?.message || "Data audit tidak valid.",
          "error"
        );
        return false;
      }

      await putAuditRecord(parsed.data);

      // If ADJUSTMENT is selected and difference !== 0, create a new ADJUSTMENT transaction
      // without ever altering historical transactions.
      if (input.audit_method === "ADJUSTMENT" && difference !== 0) {
        const adjTx: Transaction = {
          transaction_id: generateUuid(),
          transaction_date: input.audit_date,
          transaction_type: "ADJUSTMENT",
          account_id: input.account_id,
          amount: difference,
          category_id: "",
          description: `Penyesuaian Audit (${account.account_name})`,
          to_account_id: "",
          note: input.note.trim() || `Selisih audit ${difference}`,
          created_at: new Date().toISOString(),
          sync_status: "pending",
        };
        await putTransaction(adjTx);
      }

      await reloadLocal();
      showToast(
        input.audit_method === "ADJUSTMENT" && difference !== 0
          ? "Audit & transaksi penyesuaian saldo berhasil dicatat."
          : "Catatan audit rekonsiliasi tersimpan.",
        "success"
      );

      if (gasConfigured) {
        void syncEntityToServer("audits", "create", parsed.data.audit_id, {
          ...(parsed.data as unknown as Record<string, unknown>),
          create_adjustment: false,
        }).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
        if (input.audit_method === "ADJUSTMENT" && difference !== 0) {
          void syncPendingTransactions().then(async (outcome) => {
            await reloadLocal();
            if (!outcome.ok && outcome.mode === "error") {
              showToast(outcome.message || METREX_ERRORS.SYNC_FAILED, "error");
            }
          });
        }
      }
      return true;
    },
    [accounts, gasConfigured, reloadLocal, showToast]
  );

  const removeAudit = React.useCallback(
    async (auditId: string) => {
      await deleteAuditRecord(auditId);
      await reloadLocal();
      showToast("Riwayat audit dihapus permanen.", "success");
      if (gasConfigured) {
        void syncEntityToServer("audits", "delete", auditId).then((res) => {
          if (!res.ok && res.mode === "error") {
            showToast(res.message || METREX_ERRORS.GAS_ERROR, "error");
          }
        });
      }
    },
    [gasConfigured, reloadLocal, showToast]
  );

  const value = React.useMemo<MeTrexContextValue>(
    () => ({
      isHydrated,
      isOnline,
      isSyncing,
      gasConfigured,
      lastSyncedAt,
      accounts,
      transactions: rawSnapshot.transactions,
      categories: rawSnapshot.categories,
      savings,
      savingsContributions: rawSnapshot.savingsContributions,
      wishlist: rawSnapshot.wishlist,
      audits: rawSnapshot.audits,
      auditLogs: rawSnapshot.auditLogs,
      totalAssets,
      monthlySummary,
      allTimeSummary,
      pendingCount,
      failedCount,
      snapshot,
      syncNow,
      saveTransaction,
      removeTransaction,
      updateOpeningBalance,
      saveSaving,
      removeSaving,
      addContribution,
      removeContribution,
      saveWishlistItem,
      removeWishlistItem,
      submitAudit,
      removeAudit,
    }),
    [
      isHydrated,
      isOnline,
      isSyncing,
      gasConfigured,
      lastSyncedAt,
      accounts,
      rawSnapshot.transactions,
      rawSnapshot.categories,
      savings,
      rawSnapshot.savingsContributions,
      rawSnapshot.wishlist,
      rawSnapshot.audits,
      rawSnapshot.auditLogs,
      totalAssets,
      monthlySummary,
      allTimeSummary,
      pendingCount,
      failedCount,
      snapshot,
      syncNow,
      saveTransaction,
      removeTransaction,
      updateOpeningBalance,
      saveSaving,
      removeSaving,
      addContribution,
      removeContribution,
      saveWishlistItem,
      removeWishlistItem,
      submitAudit,
      removeAudit,
    ]
  );

  return (
    <MeTrexContext.Provider value={value}>{children}</MeTrexContext.Provider>
  );
}

export function useMeTrex() {
  const ctx = React.useContext(MeTrexContext);
  if (!ctx) {
    throw new Error("useMeTrex must be used within MeTrexProvider");
  }
  return ctx;
}
