"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMeTrex } from "@/components/providers/MeTrexProvider";
import { todayISO } from "@/lib/accounting";
import { METREX_ERRORS } from "@/lib/errors";
import { cn, generateUuid } from "@/lib/utils";
import type { Transaction, TransactionType } from "@/types/metrex";

const TX_TYPE_TABS: { value: TransactionType; label: string }[] = [
  { value: "EXPENSE", label: "Keluar" },
  { value: "INCOME", label: "Masuk" },
  { value: "TRANSFER", label: "Transfer" },
  { value: "ADJUSTMENT", label: "Koreksi" },
];

function TransactionForm({
  initialTx,
  defaultType,
  onClose,
}: {
  initialTx?: Transaction | null;
  defaultType: TransactionType;
  onClose: () => void;
}) {
  const { accounts, categories, saveTransaction } = useMeTrex();
  const reduced = useReducedMotion();

  const [txType, setTxType] = React.useState<TransactionType>(
    initialTx?.transaction_type ?? defaultType
  );
  const [date, setDate] = React.useState(
    initialTx?.transaction_date ?? todayISO()
  );
  const [accountId, setAccountId] = React.useState(
    initialTx?.account_id ?? accounts[0]?.account_id ?? "ACC-CASH"
  );
  const [toAccountId, setToAccountId] = React.useState(
    initialTx?.to_account_id || accounts[1]?.account_id || "ACC-KROM"
  );
  const [amountInput, setAmountInput] = React.useState(
    initialTx ? String(initialTx.amount) : ""
  );
  const [categoryId, setCategoryId] = React.useState(
    initialTx?.category_id ?? ""
  );
  const [description, setDescription] = React.useState(
    initialTx?.description ?? ""
  );
  const [note, setNote] = React.useState(initialTx?.note ?? "");
  const [errorMsg, setErrorMsg] = React.useState("");
  const [isSaving, setIsSaving] = React.useState(false);

  const filteredCategories = React.useMemo(() => {
    if (txType === "INCOME") {
      return categories.filter((c) => c.category_type === "INCOME" && c.is_active);
    }
    if (txType === "EXPENSE") {
      return categories.filter((c) => c.category_type === "EXPENSE" && c.is_active);
    }
    return [];
  }, [categories, txType]);

  const effectiveCategoryId = React.useMemo(() => {
    if (txType !== "INCOME" && txType !== "EXPENSE") return "";
    if (filteredCategories.some((c) => c.category_id === categoryId)) {
      return categoryId;
    }
    return filteredCategories[0]?.category_id ?? "";
  }, [txType, filteredCategories, categoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const parsedAmount = Number(amountInput.replace(/,/g, "").trim());
    if (!amountInput.trim() || Number.isNaN(parsedAmount) || parsedAmount === 0) {
      setErrorMsg(METREX_ERRORS.EMPTY_AMOUNT);
      return;
    }

    if (txType !== "ADJUSTMENT" && parsedAmount < 0) {
      setErrorMsg("Nominal harus lebih dari 0.");
      return;
    }

    if (txType === "TRANSFER" && accountId === toAccountId) {
      setErrorMsg("Akun tujuan tidak boleh sama dengan akun asal.");
      return;
    }

    setIsSaving(true);
    try {
      const ok = await saveTransaction({
        transaction_id: initialTx?.transaction_id ?? generateUuid(),
        transaction_date: date,
        transaction_type: txType,
        account_id: accountId,
        amount: parsedAmount,
        category_id: effectiveCategoryId,
        description: description.trim(),
        to_account_id: txType === "TRANSFER" ? toAccountId : "",
        note: note.trim(),
        created_at: initialTx?.created_at,
      });
      if (ok) {
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <div
        role="tablist"
        aria-label="Tipe transaksi"
        className="grid grid-cols-4 rounded-2xl border border-white/10 bg-[#0D0B14]/80 p-1"
      >
        {TX_TYPE_TABS.map((tab) => {
          const active = txType === tab.value;
          return (
            <motion.button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              onClick={() => setTxType(tab.value)}
              className={cn(
                "relative rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer",
                active ? "text-white" : "text-white/60 hover:text-white"
              )}
            >
              {active && (
                <motion.span
                  layoutId="tx-type-active-pill"
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 400, damping: 32 }
                  }
                  className="absolute inset-0 rounded-xl bg-[#8B5CF6] shadow-[0_4px_14px_rgba(139,92,246,0.45)]"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </motion.button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/70">Tanggal</label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/70">
            {txType === "ADJUSTMENT" ? "Nominal (+/- IDR)" : "Nominal (IDR)"}
          </label>
          <Input
            type="number"
            step="any"
            inputMode="numeric"
            placeholder={
              txType === "ADJUSTMENT"
                ? "Contoh: -25000 atau 50000"
                : "Contoh: 50000"
            }
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/70">
            {txType === "TRANSFER" ? "Dari Akun" : "Akun"}
          </label>
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger>
              <SelectValue placeholder="Pilih akun" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((acc) => (
                <SelectItem key={acc.account_id} value={acc.account_id}>
                  {acc.account_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {txType === "TRANSFER" ? (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/70">
              Ke Akun
            </label>
            <Select value={toAccountId} onValueChange={setToAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih akun tujuan" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((acc) => (
                  <SelectItem key={acc.account_id} value={acc.account_id}>
                    {acc.account_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : txType === "INCOME" || txType === "EXPENSE" ? (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/70">
              Kategori
            </label>
            <Select
              value={effectiveCategoryId}
              onValueChange={setCategoryId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                {filteredCategories.map((cat) => (
                  <SelectItem key={cat.category_id} value={cat.category_id}>
                    {cat.category_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-3.5 py-2.5 text-xs text-[#C4B5FD] flex items-center">
            Gunakan angka positif (+) untuk menambah atau negatif (-) untuk
            mengurangi saldo akun.
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-white/70">Deskripsi</label>
        <Input
          placeholder={
            txType === "TRANSFER"
              ? "Contoh: Pindah dana ke SeaBank"
              : "Contoh: Makan siang / Gaji bulanan"
          }
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium text-white/70">
          Catatan (Opsional)
        </label>
        <Textarea
          placeholder="Catatan tambahan..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="min-h-[70px]"
        />
      </div>

      {errorMsg && (
        <p className="rounded-xl border border-[#FB7185]/35 bg-[#FB7185]/10 px-3 py-2 text-xs text-[#FB7185]">
          {errorMsg}
        </p>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-1">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isSaving}
        >
          Batal
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving
            ? "Menyimpan..."
            : initialTx
              ? "Simpan Perubahan"
              : "Simpan Transaksi"}
        </Button>
      </div>
    </form>
  );
}

export function TransactionModal({
  open,
  onOpenChange,
  initialTx,
  defaultType = "EXPENSE",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTx?: Transaction | null;
  defaultType?: TransactionType;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {initialTx ? "Edit Transaksi" : "Tambah Transaksi"}
          </DialogTitle>
          <DialogDescription>
            Disimpan langsung ke perangkat dan otomatis masuk antrean sinkronisasi.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <TransactionForm
            key={`${initialTx?.transaction_id ?? "new"}-${defaultType}`}
            initialTx={initialTx}
            defaultType={defaultType}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
