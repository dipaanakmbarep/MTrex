"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { generateUuid } from "@/lib/utils";

export type ToastType = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  title: string;
  type: ToastType;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  showToast: (
    title: string,
    type?: ToastType,
    options?: { actionLabel?: string; onAction?: () => void }
  ) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = React.useCallback(
    (
      title: string,
      type: ToastType = "info",
      options?: { actionLabel?: string; onAction?: () => void }
    ) => {
      const id = generateUuid();
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id,
          title,
          type,
          actionLabel: options?.actionLabel,
          onAction: options?.onAction,
        },
      ]);
      setTimeout(() => {
        dismiss(id);
      }, 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-24 right-4 left-4 sm:left-auto sm:bottom-6 sm:w-96 z-[60] flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-center gap-3 rounded-2xl glass-surface-elevated px-4 py-3 text-sm text-white shadow-2xl border",
              t.type === "success" && "border-[#34D399]/35",
              t.type === "error" && "border-[#FB7185]/40",
              t.type === "info" && "border-[#A78BFA]/35"
            )}
          >
            {t.type === "success" && (
              <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0" />
            )}
            {t.type === "error" && (
              <AlertCircle className="h-4 w-4 text-[#FB7185] shrink-0" />
            )}
            {t.type === "info" && (
              <Info className="h-4 w-4 text-[#C4B5FD] shrink-0" />
            )}
            <span className="flex-1 text-xs sm:text-sm leading-snug">
              {t.title}
            </span>
            {t.actionLabel && t.onAction && (
              <button
                type="button"
                onClick={() => {
                  t.onAction?.();
                  dismiss(t.id);
                }}
                className="rounded-lg bg-[#8B5CF6]/25 px-2.5 py-1 text-xs font-medium text-[#C4B5FD] hover:bg-[#8B5CF6]/40 cursor-pointer"
              >
                {t.actionLabel}
              </button>
            )}
            <button
              type="button"
              aria-label="Tutup notifikasi"
              onClick={() => dismiss(t.id)}
              className="rounded-lg p-1 text-white/50 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
