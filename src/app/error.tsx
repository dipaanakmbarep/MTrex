"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <GlassCard elevated className="max-w-md w-full text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FB7185]/15 border border-[#FB7185]/30 text-[#FB7185]">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-white">
            Halaman mengalami gangguan
          </h2>
          <p className="text-sm text-white/65">
            Data lokal tetap aman di IndexedDB. Silakan coba muat ulang.
          </p>
        </div>
        <Button type="button" onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          Coba Lagi
        </Button>
      </GlassCard>
    </div>
  );
}
