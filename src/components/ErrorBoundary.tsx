"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-4">
          <GlassCard elevated className="max-w-md w-full text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FB7185]/15 border border-[#FB7185]/30 text-[#FB7185]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-white">
                Terjadi kendala tampilan
              </h2>
              <p className="text-sm text-white/65">
                Tenang, data keuanganmu tetap aman tersimpan di perangkat.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Muat Ulang Halaman
            </Button>
          </GlassCard>
        </div>
      );
    }

    return this.props.children;
  }
}
