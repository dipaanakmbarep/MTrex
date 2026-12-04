"use client";

import * as React from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useMeTrex } from "@/components/providers/MeTrexProvider";
import { formatIDR } from "@/lib/accounting";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SlideFade, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import { TransactionModal } from "@/components/transactions/TransactionModal";
import type { Transaction, TransactionType } from "@/types/metrex";

const TYPE_LABEL: Record<TransactionType, string> = {
  INCOME: "Pemasukan",
  EXPENSE: "Pengeluaran",
  TRANSFER: "Transfer",
  ADJUSTMENT: "Penyesuaian",
};

export function TransactionsView() {
  const {
    isHydrated,
    isOnline,
    isSyncing,
    accounts,
    categories,
    transactions,
    syncNow,
    removeTransaction,
  } = useMeTrex();

  const [search, setSearch] = React.useState("");
  const [accountFilter, setAccountFilter] = React.useState("ALL");
  const [typeFilter, setTypeFilter] = React.useState("ALL");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<Transaction | null>(null);
  const [detailTx, setDetailTx] = React.useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Transaction | null>(null);

  const accountMap = React.useMemo(
    () => new Map(accounts.map((a) => [a.account_id, a.account_name])),
    [accounts]
  );

  const categoryMap = React.useMemo(
    () => new Map(categories.map((c) => [c.category_id, c.category_name])),
    [categories]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (
        accountFilter !== "ALL" &&
        tx.account_id !== accountFilter &&
        tx.to_account_id !== accountFilter
      ) {
        return false;
      }
      if (typeFilter !== "ALL" && tx.transaction_type !== typeFilter) {
        return false;
      }
      if (categoryFilter !== "ALL" && tx.category_id !== categoryFilter) {
        return false;
      }
      if (dateFrom && tx.transaction_date < dateFrom) return false;
      if (dateTo && tx.transaction_date > dateTo) return false;
      if (q) {
        const desc = tx.description.toLowerCase();
        const note = tx.note.toLowerCase();
        const cat = (categoryMap.get(tx.category_id) ?? "").toLowerCase();
        if (!desc.includes(q) && !note.includes(q) && !cat.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [
    transactions,
    accountFilter,
    typeFilter,
    categoryFilter,
    dateFrom,
    dateTo,
    search,
    categoryMap,
  ]);

  const resetFilters = () => {
    setSearch("");
    setAccountFilter("ALL");
    setTypeFilter("ALL");
    setCategoryFilter("ALL");
    setDateFrom("");
    setDateTo("");
  };

  const renderSyncBadge = (status: Transaction["sync_status"]) => {
    if (status === "synced") return <Badge variant="success">Synced</Badge>;
    if (status === "failed") return <Badge variant="danger">Failed</Badge>;
    return <Badge variant="warning">Pending</Badge>;
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SlideFade>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Transaksi</h1>
            <p className="text-sm text-white/60">
              Catat pemasukan, pengeluaran, transfer antar akun, dan penyesuaian.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => void syncNow(false)}
              disabled={isSyncing || !isOnline}
            >
              <RefreshCw className={isSyncing ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              Sinkronkan
            </Button>
            <Button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Tambah
            </Button>
          </div>
        </div>
      </SlideFade>

      {/* Filters */}
      <SlideFade delay={0.05}>
        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C4B5FD]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter & Pencarian
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs text-[#C4B5FD] hover:text-white cursor-pointer"
            >
              Reset Filter
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="h-4 w-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Cari deskripsi, kategori, catatan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={accountFilter} onValueChange={setAccountFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Semua Akun" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Akun</SelectItem>
                {accounts.map((acc) => (
                  <SelectItem key={acc.account_id} value={acc.account_id}>
                    {acc.account_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Semua Tipe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Tipe</SelectItem>
                <SelectItem value="INCOME">Pemasukan</SelectItem>
                <SelectItem value="EXPENSE">Pengeluaran</SelectItem>
                <SelectItem value="TRANSFER">Transfer</SelectItem>
                <SelectItem value="ADJUSTMENT">Penyesuaian</SelectItem>
              </SelectContent>
            </Select>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Semua Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Kategori</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.category_id} value={cat.category_id}>
                    {cat.category_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                aria-label="Dari tanggal"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <Input
                type="date"
                aria-label="Sampai tanggal"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>
        </GlassCard>
      </SlideFade>

      {/* Transactions List */}
      {filtered.length === 0 ? (
        <SlideFade delay={0.08}>
          <GlassCard className="py-12 text-center space-y-3">
            <p className="text-base font-medium text-white">
              Belum ada transaksi yang sesuai
            </p>
            <p className="text-sm text-white/60">
              Tambahkan transaksi pertamamu atau ubah filter pencarian.
            </p>
            <div>
              <Button
                type="button"
                onClick={() => {
                  setEditingTx(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Catat Transaksi
              </Button>
            </div>
          </GlassCard>
        </SlideFade>
      ) : (
        <StaggerContainer className="space-y-3">
          {filtered.map((tx) => {
            const accName = accountMap.get(tx.account_id) ?? tx.account_id;
            const toAccName = tx.to_account_id
              ? accountMap.get(tx.to_account_id) ?? tx.to_account_id
              : "";
            const catName =
              categoryMap.get(tx.category_id) ?? TYPE_LABEL[tx.transaction_type];
            const isPositive =
              tx.transaction_type === "INCOME" ||
              (tx.transaction_type === "ADJUSTMENT" && tx.amount > 0);
            const isTransfer = tx.transaction_type === "TRANSFER";

            return (
              <StaggerItem key={tx.transaction_id}>
                <GlassCard interactive className="p-4">
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setDetailTx(tx)}
                      className="flex items-start sm:items-center gap-3.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div
                        className={
                          isTransfer
                            ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#8B5CF6]/20 text-[#C4B5FD]"
                            : isPositive
                              ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#34D399]/15 text-[#34D399]"
                              : "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FB7185]/15 text-[#FB7185]"
                        }
                      >
                        {isTransfer ? (
                          <ArrowLeftRight className="h-[18px] w-[18px]" />
                        ) : isPositive ? (
                          <ArrowDownLeft className="h-[18px] w-[18px]" />
                        ) : (
                          <ArrowUpRight className="h-[18px] w-[18px]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-sm sm:text-base text-white truncate">
                            {tx.description || catName}
                          </p>
                          {renderSyncBadge(tx.sync_status)}
                        </div>
                        <p className="text-xs text-white/60 truncate">
                          {tx.transaction_date} •{" "}
                          {isTransfer
                            ? `${accName} → ${toAccName}`
                            : `${accName} • ${catName}`}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p
                          className={
                            isTransfer
                              ? "font-semibold text-sm sm:text-base text-[#C4B5FD] tabular-nums"
                              : isPositive
                                ? "font-semibold text-sm sm:text-base text-[#34D399] tabular-nums"
                                : "font-semibold text-sm sm:text-base text-[#FB7185] tabular-nums"
                          }
                        >
                          {isTransfer
                            ? formatIDR(tx.amount)
                            : isPositive
                              ? `+${formatIDR(Math.abs(tx.amount))}`
                              : `-${formatIDR(Math.abs(tx.amount))}`}
                        </p>
                        <p className="text-[11px] text-white/45">
                          {TYPE_LABEL[tx.transaction_type]}
                        </p>
                      </div>

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Edit transaksi"
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Hapus transaksi"
                        className="text-[#FB7185] hover:bg-[#FB7185]/15 hover:text-[#FB7185]"
                        onClick={() => setDeleteTarget(tx)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      )}

      {/* Add/Edit Modal */}
      <TransactionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        initialTx={editingTx}
      />

      {/* Transaction Details Modal */}
      <Dialog
        open={Boolean(detailTx)}
        onOpenChange={(open) => !open && setDetailTx(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Detail Transaksi</DialogTitle>
            <DialogDescription>
              Informasi lengkap transaksi tersimpan di perangkat.
            </DialogDescription>
          </DialogHeader>
          {detailTx && (
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4 py-2 border-b border-white/10">
                <span className="text-white/60">Tipe</span>
                <span className="font-medium">
                  {TYPE_LABEL[detailTx.transaction_type]}
                </span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-white/10">
                <span className="text-white/60">Nominal</span>
                <span className="font-semibold tabular-nums">
                  {formatIDR(detailTx.amount)}
                </span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-white/10">
                <span className="text-white/60">Tanggal</span>
                <span>{detailTx.transaction_date}</span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-white/10">
                <span className="text-white/60">Akun</span>
                <span>
                  {accountMap.get(detailTx.account_id) ?? detailTx.account_id}
                  {detailTx.to_account_id
                    ? ` → ${accountMap.get(detailTx.to_account_id) ?? detailTx.to_account_id}`
                    : ""}
                </span>
              </div>
              <div className="flex justify-between gap-4 py-2 border-b border-white/10">
                <span className="text-white/60">Status Sinkron</span>
                {renderSyncBadge(detailTx.sync_status)}
              </div>
              <div className="py-1">
                <p className="text-white/60 mb-1">Deskripsi</p>
                <p className="text-white">
                  {detailTx.description || "-"}
                </p>
              </div>
              <div className="py-1">
                <p className="text-white/60 mb-1">Catatan</p>
                <p className="text-white/85">{detailTx.note || "-"}</p>
              </div>
              <div className="py-1">
                <p className="text-white/50 text-xs">
                  UUID: {detailTx.transaction_id}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Hard Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Transaksi Permanen?"
        description="Tindakan ini melakukan hard delete dan tidak dapat dibatalkan. Saldo akun akan otomatis dihitung ulang."
        onConfirm={async () => {
          if (deleteTarget) {
            await removeTransaction(deleteTarget.transaction_id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
