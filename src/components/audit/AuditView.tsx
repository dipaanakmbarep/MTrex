"use client";

import * as React from "react";
import { CheckCircle2, Scale, Trash2 } from "lucide-react";
import { useMeTrex } from "@/components/providers/MeTrexProvider";
import {
  computeAuditDifference,
  formatIDR,
  todayISO,
} from "@/lib/accounting";
import { GlassCard } from "@/components/ui/glass-card";
import { CountUpNumber } from "@/components/ui/count-up";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SlideFade, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import type { AuditMethod, AuditRecord } from "@/types/metrex";

export function AuditView() {
  const { isHydrated, accounts, audits, submitAudit, removeAudit } = useMeTrex();

  const [accountId, setAccountId] = React.useState("ACC-CASH");
  const [auditDate, setAuditDate] = React.useState(todayISO());
  const [actualInput, setActualInput] = React.useState("");
  const [auditMethod, setAuditMethod] = React.useState<AuditMethod>("MANUAL");
  const [note, setNote] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<AuditRecord | null>(
    null
  );

  const effectiveAccountId = React.useMemo(() => {
    if (accounts.some((a) => a.account_id === accountId)) return accountId;
    return accounts[0]?.account_id ?? accountId;
  }, [accounts, accountId]);

  const selectedAccount = accounts.find(
    (a) => a.account_id === effectiveAccountId
  );
  const systemBalance = selectedAccount?.current_balance ?? 0;
  const parsedActual = actualInput.trim() === "" ? NaN : Number(actualInput);
  const hasActual = Number.isFinite(parsedActual);
  const difference = hasActual
    ? computeAuditDifference(systemBalance, parsedActual)
    : 0;

  const accountMap = React.useMemo(
    () => new Map(accounts.map((a) => [a.account_id, a.account_name])),
    [accounts]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasActual) return;
    setIsSubmitting(true);
    try {
      const ok = await submitAudit({
        audit_date: auditDate,
        account_id: effectiveAccountId,
        actual_balance: parsedActual,
        note,
        audit_method: auditMethod,
      });
      if (ok) {
        setActualInput("");
        setNote("");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SlideFade>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit & Rekonsiliasi</h1>
          <p className="text-sm text-white/60">
            Cocokkan saldo sistem dengan saldo riil rekening/dompet. Koreksi
            saldo membuat transaksi ADJUSTMENT baru tanpa mengubah histori lama.
          </p>
        </div>
      </SlideFade>

      <SlideFade delay={0.05}>
        <GlassCard elevated interactive>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#C4B5FD]">
              <Scale className="h-4 w-4" />
              Form Rekonsiliasi Akun
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Pilih Akun
                </label>
                <Select value={effectiveAccountId} onValueChange={setAccountId}>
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

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Saldo Sistem Saat Ini
                </label>
                <div className="flex h-11 items-center rounded-2xl border border-white/10 bg-[#0D0B14]/60 px-3.5 text-sm font-semibold text-white tabular-nums">
                  <CountUpNumber value={systemBalance} durationMs={850} />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Tanggal Audit
                </label>
                <Input
                  type="date"
                  value={auditDate}
                  onChange={(e) => setAuditDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Saldo Aktual / Riil (IDR)
                </label>
                <Input
                  type="number"
                  step="any"
                  inputMode="numeric"
                  placeholder="Masukkan saldo nyata saat ini"
                  value={actualInput}
                  onChange={(e) => setActualInput(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Metode Rekonsiliasi
                </label>
                <Select
                  value={auditMethod}
                  onValueChange={(v) => setAuditMethod(v as AuditMethod)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MANUAL">
                      MANUAL — Simpan catatan audit saja
                    </SelectItem>
                    <SelectItem value="ADJUSTMENT">
                      ADJUSTMENT — Buat transaksi koreksi saldo
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {hasActual && (
              <div className="rounded-2xl border border-white/10 bg-[#0D0B14]/75 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <p className="text-[11px] text-white/55">System Balance</p>
                  <p className="text-sm font-semibold text-white tabular-nums">
                    <CountUpNumber value={systemBalance} durationMs={800} />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-white/55">Actual Balance</p>
                  <p className="text-sm font-semibold text-[#C4B5FD] tabular-nums">
                    <CountUpNumber value={parsedActual} durationMs={800} />
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[11px] text-white/55">
                    Selisih (Actual - System)
                  </p>
                  <div className="inline-flex items-center gap-2">
                    <span
                      className={
                        difference === 0
                          ? "text-base font-bold text-[#34D399] tabular-nums"
                          : difference > 0
                            ? "text-base font-bold text-[#34D399] tabular-nums"
                            : "text-base font-bold text-[#FB7185] tabular-nums"
                      }
                    >
                      <CountUpNumber
                        value={difference}
                        durationMs={850}
                        formatter={(v) => `${v > 0 ? "+" : ""}${formatIDR(v)}`}
                      />
                    </span>
                    {difference === 0 && (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" />
                        Cocok
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70">
                Catatan Audit
              </label>
              <Textarea
                placeholder="Contoh: Cek mutasi bulanan / selisih biaya admin"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="min-h-[72px]"
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={!hasActual || isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Simpan Hasil Audit"}
              </Button>
            </div>
          </form>
        </GlassCard>
      </SlideFade>

      <SlideFade delay={0.1} className="space-y-3">
        <h2 className="text-base font-semibold text-white">Riwayat Audit</h2>
        {audits.length === 0 ? (
          <GlassCard className="py-10 text-center">
            <p className="text-sm text-white/60">
              Belum ada riwayat rekonsiliasi saldo.
            </p>
          </GlassCard>
        ) : (
          <StaggerContainer className="space-y-3">
            {audits.map((a) => (
              <StaggerItem key={a.audit_id}>
                <GlassCard
                  interactive
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm text-white">
                        {accountMap.get(a.account_id) ?? a.account_id}
                      </p>
                      <Badge
                        variant={
                          a.audit_method === "ADJUSTMENT" ? "default" : "neutral"
                        }
                      >
                        {a.audit_method}
                      </Badge>
                      <span className="text-xs text-white/50">
                        {a.audit_date}
                      </span>
                    </div>
                    <p className="text-xs text-white/65 tabular-nums">
                      Sistem: {formatIDR(a.system_balance)} • Aktual:{" "}
                      {formatIDR(a.actual_balance)}
                    </p>
                    {a.note && (
                      <p className="text-xs text-white/55">{a.note}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <span
                      className={
                        a.difference === 0
                          ? "font-semibold text-sm text-[#34D399] tabular-nums"
                          : a.difference > 0
                            ? "font-semibold text-sm text-[#34D399] tabular-nums"
                            : "font-semibold text-sm text-[#FB7185] tabular-nums"
                      }
                    >
                      Selisih: {a.difference > 0 ? "+" : ""}
                      {formatIDR(a.difference)}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Hapus catatan audit"
                      className="text-[#FB7185] hover:bg-[#FB7185]/15 hover:text-[#FB7185]"
                      onClick={() => setDeleteTarget(a)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </GlassCard>
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </SlideFade>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Riwayat Audit?"
        description="Catatan audit ini akan dihapus permanen (hard delete). Transaksi ADJUSTMENT yang sudah dibuat tetap tercatat di halaman Transaksi."
        onConfirm={async () => {
          if (deleteTarget) {
            await removeAudit(deleteTarget.audit_id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
