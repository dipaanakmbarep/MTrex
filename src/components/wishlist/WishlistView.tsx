"use client";

import * as React from "react";
import {
  ExternalLink,
  Info,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMeTrex } from "@/components/providers/MeTrexProvider";
import { formatIDR } from "@/lib/accounting";
import { GlassCard } from "@/components/ui/glass-card";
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
import type {
  WishlistItem,
  WishlistPriority,
  WishlistStatus,
} from "@/types/metrex";

const PRIORITY_BADGE: Record<
  WishlistPriority,
  "neutral" | "warning" | "danger"
> = {
  LOW: "neutral",
  MEDIUM: "warning",
  HIGH: "danger",
};

const STATUS_BADGE: Record<
  WishlistStatus,
  "neutral" | "default" | "success" | "danger"
> = {
  PLANNING: "neutral",
  SAVING: "default",
  PURCHASED: "success",
  CANCELLED: "danger",
};

export function WishlistView() {
  const { isHydrated, wishlist, savings, saveWishlistItem, removeWishlistItem } =
    useMeTrex();

  const [priorityFilter, setPriorityFilter] = React.useState<string>("ALL");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<WishlistItem | null>(
    null
  );
  const [itemName, setItemName] = React.useState("");
  const [estimatedPrice, setEstimatedPrice] = React.useState("");
  const [priority, setPriority] = React.useState<WishlistPriority>("MEDIUM");
  const [status, setStatus] = React.useState<WishlistStatus>("PLANNING");
  const [linkedSavingId, setLinkedSavingId] = React.useState("NONE");
  const [url, setUrl] = React.useState("");
  const [note, setNote] = React.useState("");

  const [deleteTarget, setDeleteTarget] = React.useState<WishlistItem | null>(
    null
  );

  const savingMap = React.useMemo(
    () => new Map(savings.map((s) => [s.saving_id, s])),
    [savings]
  );

  const filtered = React.useMemo(() => {
    return wishlist.filter((item) => {
      if (priorityFilter !== "ALL" && item.priority !== priorityFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [wishlist, priorityFilter, statusFilter]);

  const openNew = () => {
    setEditingItem(null);
    setItemName("");
    setEstimatedPrice("");
    setPriority("MEDIUM");
    setStatus("PLANNING");
    setLinkedSavingId("NONE");
    setUrl("");
    setNote("");
    setModalOpen(true);
  };

  const openEdit = (item: WishlistItem) => {
    setEditingItem(item);
    setItemName(item.item_name);
    setEstimatedPrice(String(item.estimated_price));
    setPriority(item.priority);
    setStatus(item.status);
    setLinkedSavingId(item.linked_saving_id || "NONE");
    setUrl(item.url);
    setNote(item.note);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await saveWishlistItem({
      wishlist_id: editingItem?.wishlist_id ?? generateUuid(),
      item_name: itemName.trim(),
      estimated_price: Number(estimatedPrice),
      priority,
      status,
      linked_saving_id: linkedSavingId === "NONE" ? "" : linkedSavingId,
      url: url.trim(),
      note: note.trim(),
    });
    if (ok) setModalOpen(false);
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SlideFade>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Wishlist</h1>
            <p className="text-sm text-white/60">
              Rencanakan pembelian prioritas dan hubungkan ke target tabungan.
            </p>
          </div>
          <Button type="button" onClick={openNew}>
            <Plus className="h-4 w-4" />
            Tambah Wishlist
          </Button>
        </div>
      </SlideFade>

      <SlideFade delay={0.04}>
        <div className="rounded-2xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-4 py-3 text-xs sm:text-sm text-[#C4B5FD] flex items-start gap-2.5">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Wishlist adalah rencana pembelian dan tidak memengaruhi Total Assets.
          </span>
        </div>
      </SlideFade>

      {/* Filter Bar */}
      <SlideFade delay={0.08}>
        <GlassCard className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/65">
              Filter Prioritas
            </label>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Prioritas</SelectItem>
                <SelectItem value="HIGH">HIGH</SelectItem>
                <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                <SelectItem value="LOW">LOW</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-white/65">
              Filter Status
            </label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem value="PLANNING">PLANNING</SelectItem>
                <SelectItem value="SAVING">SAVING</SelectItem>
                <SelectItem value="PURCHASED">PURCHASED</SelectItem>
                <SelectItem value="CANCELLED">CANCELLED</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </GlassCard>
      </SlideFade>

      {filtered.length === 0 ? (
        <SlideFade delay={0.1}>
          <GlassCard className="py-12 text-center space-y-3">
            <Sparkles className="h-10 w-10 text-[#A78BFA] mx-auto" />
            <p className="text-base font-medium">Wishlist masih kosong</p>
            <p className="text-sm text-white/60">
              Catat barang atau kebutuhan yang ingin kamu beli secara terencana.
            </p>
            <div>
              <Button type="button" onClick={openNew}>
                <Plus className="h-4 w-4" />
                Tambah Item
              </Button>
            </div>
          </GlassCard>
        </SlideFade>
      ) : (
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const linkedSaving = item.linked_saving_id
              ? savingMap.get(item.linked_saving_id)
              : undefined;
            return (
              <StaggerItem key={item.wishlist_id}>
                <GlassCard
                  interactive
                  className="h-full flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1.5 min-w-0">
                        <h2 className="text-base font-semibold text-white truncate">
                          {item.item_name}
                        </h2>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant={PRIORITY_BADGE[item.priority]}>
                            {item.priority}
                          </Badge>
                          <Badge variant={STATUS_BADGE[item.status]}>
                            {item.status}
                          </Badge>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Edit wishlist"
                          onClick={() => openEdit(item)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Hapus wishlist"
                          className="text-[#FB7185] hover:bg-[#FB7185]/15 hover:text-[#FB7185]"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <p className="text-xl font-bold text-[#C4B5FD] tabular-nums">
                      {formatIDR(item.estimated_price)}
                    </p>

                    {linkedSaving && (
                      <div className="rounded-xl border border-white/10 bg-[#0D0B14]/75 p-3 space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-white/70">
                            Tabungan: {linkedSaving.saving_name}
                          </span>
                          <span className="text-[#34D399] font-medium tabular-nums">
                            {linkedSaving.progress.toFixed(0)}%
                          </span>
                        </div>
                        <AnimatedProgressBar
                          value={linkedSaving.progress}
                          className="h-1.5"
                          barClassName="bg-[#8B5CF6]"
                        />
                      </div>
                    )}

                    {item.note && (
                      <p className="text-xs text-white/65 leading-relaxed">
                        {item.note}
                      </p>
                    )}
                  </div>

                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A78BFA] hover:text-[#C4B5FD] w-fit"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Buka Tautan Produk
                    </a>
                  )}
                </GlassCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      )}

      {/* Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Wishlist" : "Tambah Wishlist"}
            </DialogTitle>
            <DialogDescription>
              Hubungkan item wishlist ke target tabungan jika perlu.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70">
                Nama Item
              </label>
              <Input
                placeholder="Contoh: Monitor Ultrawide"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Estimasi Harga (IDR)
                </label>
                <Input
                  type="number"
                  min={1}
                  placeholder="4500000"
                  value={estimatedPrice}
                  onChange={(e) => setEstimatedPrice(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Prioritas
                </label>
                <Select
                  value={priority}
                  onValueChange={(v) => setPriority(v as WishlistPriority)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HIGH">HIGH</SelectItem>
                    <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                    <SelectItem value="LOW">LOW</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Status
                </label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as WishlistStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PLANNING">PLANNING</SelectItem>
                    <SelectItem value="SAVING">SAVING</SelectItem>
                    <SelectItem value="PURCHASED">PURCHASED</SelectItem>
                    <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70">
                  Link Tabungan
                </label>
                <Select
                  value={linkedSavingId}
                  onValueChange={setLinkedSavingId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Opsional" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Tidak dihubungkan</SelectItem>
                    {savings.map((s) => (
                      <SelectItem key={s.saving_id} value={s.saving_id}>
                        {s.saving_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70">
                URL Produk (Opsional)
              </label>
              <Input
                type="url"
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70">
                Catatan
              </label>
              <Textarea
                placeholder="Spesifikasi, toko, atau catatan lain..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit">Simpan Wishlist</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Item Wishlist?"
        description="Item wishlist ini akan dihapus permanen (hard delete)."
        onConfirm={async () => {
          if (deleteTarget) {
            await removeWishlistItem(deleteTarget.wishlist_id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
