"use client";

import * as React from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronDown,
  ChevronUp,
  Info,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from "lucide-react";
import { useMeTrex } from "@/components/providers/MeTrexProvider";
import { formatIDR, todayISO } from "@/lib/accounting";
import { GlassCard } from "@/components/ui/glass-card";
import { CountUpNumber } from "@/components/ui/count-up";
import { AnimatedProgressBar } from "@/components/ui/animated-progress";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SlideFade, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import { generateUuid } from "@/lib/utils";
import type { ContributionType, Saving, SavingStatus } from "@/types/metrex";

const STATUS_BADGE: Record<SavingStatus, "default" | "success" | "neutral"> = {
  ACTIVE: "default",
  COMPLETED: "success",
  PAUSED: "neutral",
};

export function SavingsView() {
  const {
    isHydrated,
    accounts,
    savings,
    savingsContributions,
    saveSaving,
    removeSaving,
    addContribution,
    removeContribution,
  } = useMeTrex();

  const [targetModalOpen, setTargetModalOpen] = React.useState(false);
  const [editingSaving, setEditingSaving] = React.useState<Saving | null>(null);
  const [savingName, setSavingName] = React.useState("");
  const [targetAmount, setTargetAmount] = React.useState("");
  const [savingStatus, setSavingStatus] = React.useState<SavingStatus>("ACTIVE");
  const [savingNote, setSavingNote] = React.useState("");

  const [contribSaving, setContribSaving] = React.useState<Saving | null>(null);
  const [contribType, setContribType] =
    React.useState<ContributionType>("DEPOSIT");
  const [contribAmount, setContribAmount] = React.useState("");
  const [contribDate, setContribDate] = React.useState(todayISO());
  const [contribSourceAcc, setContribSourceAcc] = React.useState("ACC-CASH");
  const [contribNote, setContribNote] = React.useState("");

  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>(
    {}
  );
  const [deleteSavingTarget, setDeleteSavingTarget] =
    React.useState<Saving | null>(null);
  const [deleteContribId, setDeleteContribId] = React.useState<string | null>(
    null
  );

  const accountMap = React.useMemo(
    () => new Map(accounts.map((a) => [a.account_id, a.account_name])),
    [accounts]
  );

  const totals = React.useMemo(() => {
    let target = 0;
    let collected = 0;
    let activeCount = 0;
    for (const s of savings) {
      target += s.target_amount;
      collected += s.current_amount;
      if (s.status === "ACTIVE") activeCount += 1;
    }
    return { target, collected, activeCount };
  }, [savings]);

  const openNewTarget = () => {
    setEditingSaving(null);
    setSavingName("");
    setTargetAmount("");
    setSavingStatus("ACTIVE");
    setSavingNote("");
    setTargetModalOpen(true);
  };

  const openEditTarget = (s: Saving) => {
    setEditingSaving(s);
    setSavingName(s.saving_name);
    setTargetAmount(String(s.target_amount));
    setSavingStatus(s.status);
    setSavingNote(s.note);
    setTargetModalOpen(true);
  };

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await saveSaving({
      saving_id: editingSaving?.saving_id ?? generateUuid(),
      saving_name: savingName.trim(),
      target_amount: Number(targetAmount),
      current_amount: editingSaving?.current_amount ?? 0,
      progress: editingSaving?.progress ?? 0,
      status: savingStatus,
      note: savingNote.trim(),
    });
    if (ok) setTargetModalOpen(false);
  };

  const openContribModal = (s: Saving) => {
    setContribSaving(s);
    setContribType("DEPOSIT");
    setContribAmount("");
    setContribDate(todayISO());
    setContribSourceAcc(accounts[0]?.account_id ?? "ACC-CASH");
    setContribNote("");
  };

  const handleSaveContrib = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribSaving) return;
    const ok = await addContribution({
      saving_id: contribSaving.saving_id,
      contribution_date: contribDate,
      amount: Number(contribAmount),
      contribution_type: contribType,
      source_account_id: contribSourceAcc,
      note: contribNote.trim(),
    });
    if (ok) setContribSaving(null);
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SlideFade>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Tabungan</h1>
            <p className="text-sm text-white/60">
              Alokasi tujuan finansialmu secara terstruktur.
            </p>
          </div>
          <Button type="button" onClick={openNewTarget}>
            <Plus className="h-4 w-4" />
            Target Baru
          </Button>
        </div>
      </SlideFade>

      <SlideFade delay={0.04}>
        <div className="rounded-2xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-4 py-3 text-xs sm:text-sm text-[#C4B5FD] flex items-start gap-2.5">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Savings adalah alokasi tujuan dari saldo yang kamu miliki, sehingga
            tidak dijumlahkan sebagai aset tambahan pada Total Assets.
          </span>
        </div>
      </SlideFade>

      {/* Summary Row */}
      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <StaggerItem>
          <GlassCard interactive className="p-4">
            <p className="text-xs text-white/60">Total Terkumpul</p>
            <p className="mt-1 text-xl font-bold text-[#34D399] tabular-nums">
              <CountUpNumber value={totals.collected} durationMs={950} />
            </p>
          </GlassCard>
        </StaggerItem>
        <StaggerItem>
          <GlassCard interactive className="p-4">
            <p className="text-xs text-white/60">Total Target</p>
            <p className="mt-1 text-xl font-bold text-white tabular-nums">
              <CountUpNumber value={totals.target} durationMs={950} />
            </p>
          </GlassCard>
        </StaggerItem>
        <StaggerItem>
          <GlassCard interactive className="p-4">
            <p className="text-xs text-white/60">Target Aktif</p>
            <p className="mt-1 text-xl font-bold text-[#C4B5FD] tabular-nums">
              {totals.activeCount} Target
            </p>
          </GlassCard>
        </StaggerItem>
      </StaggerContainer>

      {savings.length === 0 ? (
        <SlideFade delay={0.1}>
          <GlassCard className="py-12 text-center space-y-3">
            <PiggyBank className="h-10 w-10 text-[#A78BFA] mx-auto" />
            <p className="text-base font-medium">Belum ada target tabungan</p>
            <p className="text-sm text-white/60">
              Buat target pertamamu seperti Dana Darurat, Gadget, atau Liburan.
            </p>
            <div>
              <Button type="button" onClick={openNewTarget}>
                <Plus className="h-4 w-4" />
                Buat Target
              </Button>
            </div>
          </GlassCard>
        </SlideFade>
      ) : (
        <StaggerContainer className="space-y-4">
          {savings.map((saving) => {
            const items = savingsContributions.filter(
              (c) => c.saving_id === saving.saving_id
            );
            const expanded = Boolean(expandedIds[saving.saving_id]);
            return (
              <StaggerItem key={saving.saving_id}>
                <GlassCard interactive className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-white">
                          {saving.saving_name}
                        </h2>
                        <Badge variant={STATUS_BADGE[saving.status]}>
                          {saving.status}
                        </Badge>
                      </div>
                      {saving.note && (
                        <p className="text-xs text-white/60">{saving.note}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => openContribModal(saving)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Kontribusi
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Edit target"
                        onClick={() => openEditTarget(saving)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Hapus target"
                        className="text-[#FB7185] hover:bg-[#FB7185]/15 hover:text-[#FB7185]"
                        onClick={() => setDeleteSavingTarget(saving)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Progress Bar (capped 100%) + Actual collected value */}
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-semibold text-[#34D399] tabular-nums">
                        <CountUpNumber
                          value={saving.current_amount}
                          durationMs={950}
                        />
                      </span>
                      <span className="text-xs text-white/60 tabular-nums">
                        dari{" "}
                        <CountUpNumber
                          value={saving.target_amount}
                          durationMs={950}
                        />{" "}
                        (
                        <CountUpNumber
                          value={saving.progress}
                          decimals={1}
                          durationMs={950}
                          formatter={(v) => `${v.toFixed(1)}%`}
                        />
                        )
                      </span>
                    </div>
                    <AnimatedProgressBar value={saving.progress} />
                  </div>

                  <div className="pt-1 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({
                          ...prev,
                          [saving.saving_id]: !prev[saving.saving_id],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C4B5FD] hover:text-white cursor-pointer"
                    >
                      {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                      Riwayat Kontribusi ({items.length})
                    </button>

                    {expanded && (
                      <div className="mt-3 space-y-2">
                        {items.length === 0 ? (
                          <p className="text-xs text-white/50">
                            Belum ada deposit atau penarikan.
                          </p>
                        ) : (
                          items.map((c) => (
                            <div
                              key={c.contribution_id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0D0B14]/70 px-3 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {c.contribution_type === "DEPOSIT" ? (
                                  <ArrowDownCircle className="h-4 w-4 text-[#34D399] shrink-0" />
                                ) : (
                                  <ArrowUpCircle className="h-4 w-4 text-[#FB7185] shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="font-medium text-white truncate">
                                    {c.contribution_type === "DEPOSIT"
                                      ? "Setoran"
                                      : "Penarikan"}{" "}
                                    •{" "}
                                    {accountMap.get(c.source_account_id) ??
                                      c.source_account_id}
                                  </p>
                                  <p className="text-white/55 truncate">
                                    {c.contribution_date}
                                    {c.note ? ` • ${c.note}` : ""}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={
                                    c.contribution_type === "DEPOSIT"
                                      ? "font-semibold text-[#34D399] tabular-nums"
                                      : "font-semibold text-[#FB7185] tabular-nums"
                                  }
                                >
                                  {c.contribution_type === "DEPOSIT" ? "+" : "-"}
                                  {formatIDR(c.amount)}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Hapus kontribusi"
                                  onClick={() =>
                                    setDeleteContribId(c.contribution_id)
                                  }
                                  className="p-1 text-white/45 hover:text-[#FB7185] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </GlassCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      )}

      {/* Create/Edit Saving Modal */}
      <Dialog open={targetModalOpen} onOpenChange={setTargetModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingSaving ? "Edit Target Tabungan" : "Target Tabungan Baru"}
            </DialogTitle>
            <DialogDescription>
              Tentukan nominal target dan status alokasi tabunganmu.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTarget} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70">
                Nama Target
              </label>
              <Input
                placeholder="Contoh: Dana Darurat"
                value={savingName}
                onChange={(e) => setSavingName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Target (IDR)
                </label>
                <Input
                  type="number"
                  min={1}
                  placeholder="10000000"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Status
                </label>
                <Select
                  value={savingStatus}
                  onValueChange={(v) => setSavingStatus(v as SavingStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                    <SelectItem value="PAUSED">PAUSED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70">
                Catatan
              </label>
              <Textarea
                placeholder="Catatan tujuan tabungan..."
                value={savingNote}
                onChange={(e) => setSavingNote(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setTargetModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Target</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Contribution Modal */}
      <Dialog
        open={Boolean(contribSaving)}
        onOpenChange={(open) => !open && setContribSaving(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Catat Kontribusi — {contribSaving?.saving_name}
            </DialogTitle>
            <DialogDescription>
              Tambahkan setoran (DEPOSIT) atau penarikan (WITHDRAWAL).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveContrib} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Tipe
                </label>
                <Select
                  value={contribType}
                  onValueChange={(v) => setContribType(v as ContributionType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DEPOSIT">DEPOSIT (Setor)</SelectItem>
                    <SelectItem value="WITHDRAWAL">WITHDRAWAL (Tarik)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Tanggal
                </label>
                <Input
                  type="date"
                  value={contribDate}
                  onChange={(e) => setContribDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Nominal (IDR)
                </label>
                <Input
                  type="number"
                  min={1}
                  placeholder="500000"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Akun Sumber
                </label>
                <Select
                  value={contribSourceAcc}
                  onValueChange={setContribSourceAcc}
                >
                  <SelectTrigger>
                    <SelectValue />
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
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70">
                Catatan
              </label>
              <Input
                placeholder="Alokasi gaji bulan ini..."
                value={contribNote}
                onChange={(e) => setContribNote(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setContribSaving(null)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Kontribusi</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteSavingTarget)}
        onOpenChange={(open) => !open && setDeleteSavingTarget(null)}
        title="Hapus Target Tabungan?"
        description="Target tabungan beserta seluruh riwayat kontribusinya akan dihapus permanen (hard delete)."
        onConfirm={async () => {
          if (deleteSavingTarget) {
            await removeSaving(deleteSavingTarget.saving_id);
            setDeleteSavingTarget(null);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteContribId)}
        onOpenChange={(open) => !open && setDeleteContribId(null)}
        title="Hapus Kontribusi?"
        description="Riwayat kontribusi ini akan dihapus permanen dan progress tabungan dihitung ulang."
        onConfirm={async () => {
          if (deleteContribId) {
            await removeContribution(deleteContribId);
            setDeleteContribId(null);
          }
        }}
      />
    </div>
  );
}
