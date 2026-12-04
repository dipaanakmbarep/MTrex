"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CloudOff,
  Download,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { useMeTrex } from "@/components/providers/MeTrexProvider";
import { formatIDR } from "@/lib/accounting";
import {
  exportBackupCSV,
  exportBackupJSON,
  exportBackupXLSX,
} from "@/lib/export";
import { GlassCard } from "@/components/ui/glass-card";
import { CountUpNumber } from "@/components/ui/count-up";
import { AnimatedProgressBar } from "@/components/ui/animated-progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InteractiveCard,
  SlideFade,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/motion";
import { TransactionModal } from "@/components/transactions/TransactionModal";
import { useToast } from "@/components/ui/toast";
import type { Account } from "@/types/metrex";

export function DashboardView() {
  const { showToast } = useToast();
  const {
    isHydrated,
    isOnline,
    isSyncing,
    gasConfigured,
    accounts,
    categories,
    transactions,
    savings,
    totalAssets,
    monthlySummary,
    pendingCount,
    failedCount,
    snapshot,
    syncNow,
    updateOpeningBalance,
  } = useMeTrex();

  const [txModalOpen, setTxModalOpen] = React.useState(false);
  const [editingAccount, setEditingAccount] = React.useState<Account | null>(
    null
  );
  const [openingInput, setOpeningInput] = React.useState("");
  const [exportMenuOpen, setExportMenuOpen] = React.useState(false);

  const accountMap = React.useMemo(
    () => new Map(accounts.map((a) => [a.account_id, a.account_name])),
    [accounts]
  );

  const categoryMap = React.useMemo(
    () => new Map(categories.map((c) => [c.category_id, c.category_name])),
    [categories]
  );

  const recentTransactions = React.useMemo(
    () => transactions.slice(0, 5),
    [transactions]
  );

  const topSavings = React.useMemo(() => savings.slice(0, 3), [savings]);
  const queueTotal = pendingCount + failedCount;

  const openEditOpening = (acc: Account) => {
    setEditingAccount(acc);
    setOpeningInput(String(acc.opening_balance));
  };

  const handleSaveOpening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    const val = Number(openingInput);
    if (!Number.isFinite(val) || val < 0) {
      showToast("Saldo awal harus berupa angka >= 0.", "error");
      return;
    }
    const ok = await updateOpeningBalance(editingAccount.account_id, val);
    if (ok) setEditingAccount(null);
  };

  const handleExport = async (kind: "json" | "csv" | "xlsx") => {
    setExportMenuOpen(false);
    try {
      if (kind === "json") {
        exportBackupJSON(snapshot);
      } else if (kind === "csv") {
        exportBackupCSV(transactions, accounts, categories);
      } else {
        await exportBackupXLSX(snapshot);
      }
      showToast(`Backup ${kind.toUpperCase()} berhasil diunduh.`, "success");
    } catch {
      showToast("Gagal mengekspor data backup.", "error");
    }
  };

  const flowTotal = monthlySummary.income + monthlySummary.expense;
  const incomeRatio =
    flowTotal > 0 ? Math.round((monthlySummary.income / flowTotal) * 100) : 50;

  if (!isHydrated) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 w-full rounded-[24px]" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Local-first status notice when GAS backend isn't connected */}
      {isOnline && !gasConfigured && (
        <SlideFade>
          <div className="rounded-2xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-4 py-2.5 text-xs sm:text-sm text-[#C4B5FD] flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <CloudOff className="h-4 w-4 shrink-0" />
              Mode Local-First aktif — semua data tersimpan aman di perangkat (IndexedDB).
            </span>
          </div>
        </SlideFade>
      )}

      {/* Hero Total Assets GlassCard with Shimmer */}
      <SlideFade>
        <GlassCard shimmer elevated interactive className="p-6 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#C4B5FD]">
                  Total Assets
                </span>
                <Badge variant={queueTotal > 0 ? "warning" : "success"}>
                  <span className="relative flex h-2 w-2 items-center justify-center">
                    <span
                      aria-hidden="true"
                      className={
                        queueTotal > 0
                          ? "sync-pulse-ring absolute inline-flex h-full w-full rounded-full bg-amber-300"
                          : "sync-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#34D399]"
                      }
                    />
                    <span
                      className={
                        queueTotal > 0
                          ? "relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-300"
                          : "relative inline-flex h-1.5 w-1.5 rounded-full bg-[#34D399]"
                      }
                    />
                  </span>
                  {queueTotal > 0
                    ? `${queueTotal} menunggu sinkron`
                    : gasConfigured
                      ? "Tersinkron"
                      : "Tersimpan Lokal"}
                </Badge>
              </div>
              <div className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white tabular-nums">
                <CountUpNumber value={totalAssets} durationMs={1050} />
              </div>
              <p className="text-xs sm:text-sm text-white/60">
                Akumulasi saldo aktif dari Cash, KromBank, dan SeaBank.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                size="lg"
                onClick={() => setTxModalOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Catat Transaksi
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => void syncNow(false)}
                disabled={isSyncing || !isOnline}
              >
                <RefreshCw
                  className={isSyncing ? "h-4 w-4 animate-spin" : "h-4 w-4"}
                />
                Sync
              </Button>

              <div className="relative">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setExportMenuOpen((v) => !v)}
                >
                  <Download className="h-4 w-4" />
                  Export
                </Button>
                {exportMenuOpen && (
                  <div className="absolute right-0 mt-2 w-44 rounded-2xl glass-surface-elevated p-1.5 z-30 shadow-2xl">
                    <button
                      type="button"
                      onClick={() => void handleExport("xlsx")}
                      className="w-full text-left rounded-xl px-3 py-2 text-xs font-medium text-white hover:bg-[#8B5CF6]/25 cursor-pointer"
                    >
                      Backup Excel (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExport("csv")}
                      className="w-full text-left rounded-xl px-3 py-2 text-xs font-medium text-white hover:bg-[#8B5CF6]/25 cursor-pointer"
                    >
                      Transaksi CSV (.csv)
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExport("json")}
                      className="w-full text-left rounded-xl px-3 py-2 text-xs font-medium text-white hover:bg-[#8B5CF6]/25 cursor-pointer"
                    >
                      Full Snapshot (.json)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </GlassCard>
      </SlideFade>

      {/* 3 Wallet Cards */}
      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {accounts.map((acc) => {
          const isCash = acc.account_id === "ACC-CASH";
          return (
            <StaggerItem key={acc.account_id}>
              <InteractiveCard>
                <GlassCard
                  shimmer
                  interactive
                  className="p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/30 text-[#C4B5FD]">
                        {isCash ? (
                          <Wallet className="h-5 w-5" />
                        ) : (
                          <Landmark className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-white">
                          {acc.account_name}
                        </p>
                        <p className="text-[11px] text-white/50">
                          {acc.account_id}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditOpening(acc)}
                      aria-label={`Edit saldo awal ${acc.account_name}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] text-white/75 hover:bg-white/[0.12] hover:text-white cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      Saldo Awal
                    </button>
                  </div>

                  <div className="mt-4">
                    <p className="text-xl font-bold text-white tabular-nums">
                      <CountUpNumber value={acc.current_balance} durationMs={900} />
                    </p>
                    <p className="mt-1 text-xs text-white/55 tabular-nums">
                      Saldo awal: {formatIDR(acc.opening_balance)}
                    </p>
                  </div>
                </GlassCard>
              </InteractiveCard>
            </StaggerItem>
          );
        })}
      </StaggerContainer>

      {/* Summary + Savings Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SlideFade delay={0.12}>
          <GlassCard interactive className="h-full space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Arus Kas Bulan Ini
                </h2>
                <p className="text-xs text-white/55">
                  Transfer antar akun tidak dihitung sebagai pengeluaran.
                </p>
              </div>
              <Badge
                variant={monthlySummary.net >= 0 ? "success" : "danger"}
              >
                Net{" "}
                <CountUpNumber
                  value={monthlySummary.net}
                  durationMs={950}
                  formatter={(v) => `${v >= 0 ? "+" : ""}${formatIDR(v)}`}
                />
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#34D399]/20 bg-[#34D399]/10 p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#34D399]">
                  <ArrowDownLeft className="h-3.5 w-3.5" />
                  Pemasukan
                </div>
                <p className="mt-1.5 text-lg font-bold text-white tabular-nums">
                  <CountUpNumber value={monthlySummary.income} durationMs={950} />
                </p>
              </div>
              <div className="rounded-2xl border border-[#FB7185]/20 bg-[#FB7185]/10 p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#FB7185]">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Pengeluaran
                </div>
                <p className="mt-1.5 text-lg font-bold text-white tabular-nums">
                  <CountUpNumber value={monthlySummary.expense} durationMs={950} />
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-white/60">
                <span>Rasio Pemasukan vs Pengeluaran</span>
                <span className="tabular-nums">{incomeRatio}% masuk</span>
              </div>
              <AnimatedProgressBar
                value={incomeRatio}
                className="bg-[#FB7185]/35"
                barClassName="bg-gradient-to-r from-[#34D399] to-[#6EE7B7]"
              />
            </div>
          </GlassCard>
        </SlideFade>

        <SlideFade delay={0.16}>
          <GlassCard interactive className="h-full flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Ringkasan Tabungan
                </h2>
                <p className="text-xs text-white/55">
                  Alokasi tujuan (tidak menambah Total Assets).
                </p>
              </div>
              <Link
                href="/savings"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-white"
              >
                Kelola
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {topSavings.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#0D0B14]/60 p-6 text-center space-y-2">
                <PiggyBank className="h-7 w-7 text-[#A78BFA] mx-auto" />
                <p className="text-sm text-white/70">
                  Belum ada target tabungan aktif.
                </p>
                <Link
                  href="/savings"
                  className="inline-block text-xs font-medium text-[#C4B5FD] underline"
                >
                  Buat target sekarang
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {topSavings.map((s) => (
                  <div
                    key={s.saving_id}
                    className="rounded-2xl border border-white/10 bg-[#0D0B14]/60 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-white truncate">
                        {s.saving_name}
                      </span>
                      <span className="text-xs font-semibold text-[#34D399] tabular-nums">
                        <CountUpNumber
                          value={s.progress}
                          decimals={0}
                          durationMs={900}
                          formatter={(v) => `${v.toFixed(0)}%`}
                        />
                      </span>
                    </div>
                    <AnimatedProgressBar value={s.progress} className="h-2" />
                    <div className="flex justify-between text-[11px] text-white/55 tabular-nums">
                      <span>Terkumpul {formatIDR(s.current_amount)}</span>
                      <span>Target {formatIDR(s.target_amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </SlideFade>
      </div>

      {/* Recent Transactions */}
      <SlideFade delay={0.2}>
        <GlassCard interactive className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Transaksi Terbaru
              </h2>
              <p className="text-xs text-white/55">
                5 aktivitas keuangan terakhir di perangkatmu.
              </p>
            </div>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-white"
            >
              Lihat Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0D0B14]/60 p-8 text-center space-y-2">
              <p className="text-sm text-white/70">Belum ada transaksi tercatat.</p>
              <Button
                type="button"
                size="sm"
                onClick={() => setTxModalOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Transaksi Pertama
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentTransactions.map((tx) => {
                const accName = accountMap.get(tx.account_id) ?? tx.account_id;
                const toAccName = tx.to_account_id
                  ? accountMap.get(tx.to_account_id) ?? tx.to_account_id
                  : "";
                const catName =
                  categoryMap.get(tx.category_id) ?? tx.transaction_type;
                const isPositive =
                  tx.transaction_type === "INCOME" ||
                  (tx.transaction_type === "ADJUSTMENT" && tx.amount > 0);
                const isTransfer = tx.transaction_type === "TRANSFER";

                return (
                  <div
                    key={tx.transaction_id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0D0B14]/65 px-3.5 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={
                          isTransfer
                            ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#8B5CF6]/20 text-[#C4B5FD]"
                            : isPositive
                              ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#34D399]/15 text-[#34D399]"
                              : "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FB7185]/15 text-[#FB7185]"
                        }
                      >
                        {isTransfer ? (
                          <ArrowLeftRight className="h-4 w-4" />
                        ) : isPositive ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {tx.description || catName}
                        </p>
                        <p className="text-xs text-white/55 truncate">
                          {tx.transaction_date} •{" "}
                          {isTransfer
                            ? `${accName} → ${toAccName}`
                            : `${accName} • ${catName}`}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={
                          isTransfer
                            ? "text-sm font-semibold text-[#C4B5FD] tabular-nums"
                            : isPositive
                              ? "text-sm font-semibold text-[#34D399] tabular-nums"
                              : "text-sm font-semibold text-[#FB7185] tabular-nums"
                        }
                      >
                        {isTransfer
                          ? formatIDR(tx.amount)
                          : isPositive
                            ? `+${formatIDR(Math.abs(tx.amount))}`
                            : `-${formatIDR(Math.abs(tx.amount))}`}
                      </p>
                      <span className="text-[10px] uppercase tracking-wider text-white/45">
                        {tx.sync_status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </SlideFade>

      <TransactionModal open={txModalOpen} onOpenChange={setTxModalOpen} />

      {/* Edit Opening Balance Modal */}
      <Dialog
        open={Boolean(editingAccount)}
        onOpenChange={(open) => !open && setEditingAccount(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Edit Saldo Awal — {editingAccount?.account_name}
            </DialogTitle>
            <DialogDescription>
              Saldo saat ini akan dihitung ulang otomatis dari saldo awal dan
              seluruh transaksi akun ini.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveOpening} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70">
                Saldo Awal (IDR)
              </label>
              <Input
                type="number"
                min={0}
                step="any"
                inputMode="numeric"
                value={openingInput}
                onChange={(e) => setOpeningInput(e.target.value)}
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditingAccount(null)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Saldo Awal</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
