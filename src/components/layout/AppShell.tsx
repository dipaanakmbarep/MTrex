"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftRight,
  Cloud,
  CloudOff,
  LayoutDashboard,
  PiggyBank,
  RefreshCw,
  Scale,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMeTrex } from "@/components/providers/MeTrexProvider";
import { METREX_ERRORS } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SplashScreen } from "@/components/layout/SplashScreen";
import { TopProgressBar } from "@/components/layout/TopProgressBar";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/savings", label: "Tabungan", icon: PiggyBank },
  { href: "/wishlist", label: "Wishlist", icon: Sparkles },
  { href: "/audit", label: "Audit", icon: Scale },
] as const;

function StatusPulseDot({
  tone,
}: {
  tone: "offline" | "cloud" | "local";
}) {
  const dotColor =
    tone === "offline"
      ? "bg-amber-300"
      : tone === "cloud"
        ? "bg-[#34D399]"
        : "bg-[#C4B5FD]";

  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
      <span
        aria-hidden="true"
        className={cn(
          "sync-pulse-ring absolute inline-flex h-full w-full rounded-full opacity-75",
          dotColor
        )}
      />
      <span
        className={cn("relative inline-flex h-2 w-2 rounded-full", dotColor)}
      />
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const {
    isHydrated,
    isOnline,
    isSyncing,
    gasConfigured,
    pendingCount,
    failedCount,
    syncNow,
  } = useMeTrex();

  const queueCount = pendingCount + failedCount;
  const statusTone = !isOnline ? "offline" : gasConfigured ? "cloud" : "local";

  return (
    <div className="relative min-h-dvh flex flex-col lg:flex-row bg-[#08070D] text-white overflow-x-hidden">
      <SplashScreen isHydrated={isHydrated} />
      <TopProgressBar isSyncing={isSyncing} />

      {/* Ambient Violet Glow Pulse Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="ambient-glow-orb absolute -top-28 left-1/2 -translate-x-1/2 h-[380px] w-[640px] rounded-full bg-[#8B5CF6]/18 blur-[120px]" />
        <div className="ambient-glow-orb-delayed absolute bottom-10 -right-24 h-[320px] w-[320px] rounded-full bg-[#A78BFA]/12 blur-[110px]" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 p-4 z-30">
        <div className="flex flex-col h-full rounded-[24px] glass-surface p-5">
          <Link href="/" className="flex items-center gap-3 px-2 py-1 group">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#15121F] border border-white/10 p-1 shadow-[0_0_24px_rgba(139,92,246,0.35)] transition-transform duration-200 group-hover:scale-[1.03]">
              <Image
                src="/metrex.png"
                alt="Logo MeTrex"
                width={32}
                height={32}
                priority
                className="h-8 w-8 object-contain"
              />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-white">
                MeTrex
              </p>
              <p className="text-[11px] text-[#C4B5FD]/80">
                Know Your Money. Control Your Moves.
              </p>
            </div>
          </Link>

          <nav aria-label="Navigasi utama" className="mt-8 flex-1 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-medium transition-colors duration-200",
                    active
                      ? "text-white"
                      : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-active-pill"
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 380, damping: 30 }
                      }
                      className="absolute inset-0 rounded-2xl bg-[#8B5CF6]/22 border border-[#8B5CF6]/45 shadow-[0_0_24px_-8px_rgba(139,92,246,0.65)]"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 h-[18px] w-[18px] shrink-0",
                      active ? "text-[#C4B5FD]" : "text-white/55"
                    )}
                  />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Sync Status Card */}
          <div className="rounded-2xl border border-white/10 bg-[#0D0B14]/75 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium">
                <StatusPulseDot tone={statusTone} />
                {!isOnline ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-amber-300" />
                    <span className="text-amber-300">Offline</span>
                  </>
                ) : gasConfigured ? (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-[#34D399]" />
                    <span className="text-[#34D399]">Cloud Terhubung</span>
                  </>
                ) : (
                  <>
                    <CloudOff className="h-3.5 w-3.5 text-[#C4B5FD]" />
                    <span className="text-[#C4B5FD]">Local-First</span>
                  </>
                )}
              </div>
              {queueCount > 0 && (
                <span className="rounded-full bg-[#8B5CF6]/25 px-2 py-0.5 text-[11px] font-medium text-[#C4B5FD] tabular-nums">
                  {queueCount} antrean
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void syncNow(false)}
              disabled={isSyncing || !isOnline}
              className="w-full"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isSyncing && "animate-spin")}
              />
              {isSyncing ? "Menyinkronkan..." : "Sinkronkan"}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 flex-1 lg:pl-72 flex flex-col min-h-dvh overflow-x-hidden">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 border-b border-white/10 bg-[#08070D]/80 backdrop-blur-xl px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#15121F] border border-white/10 p-1 shadow-[0_0_18px_rgba(139,92,246,0.35)]">
              <Image
                src="/metrex.png"
                alt="Logo MeTrex"
                width={24}
                height={24}
                priority
                className="h-6 w-6 object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">MeTrex</p>
              <p className="text-[10px] text-[#C4B5FD]/75 mt-0.5">
                Control Your Moves
              </p>
            </div>
          </Link>

          <motion.button
            type="button"
            whileTap={reduced ? undefined : { scale: 0.97 }}
            onClick={() => void syncNow(false)}
            disabled={isSyncing || !isOnline}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs text-white/85 hover:bg-white/[0.12] disabled:opacity-50 cursor-pointer"
          >
            <StatusPulseDot tone={statusTone} />
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5 text-[#C4B5FD]",
                isSyncing && "animate-spin"
              )}
            />
            <span>
              {!isOnline
                ? "Offline"
                : queueCount > 0
                  ? `${queueCount} Antrean`
                  : gasConfigured
                    ? "Sinkron"
                    : "Lokal"}
            </span>
          </motion.button>
        </header>

        {/* Offline status ribbon */}
        {!isOnline && (
          <div className="mx-4 mt-3 lg:mx-8 lg:mt-5 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs sm:text-sm text-amber-200 flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>{METREX_ERRORS.OFFLINE}</span>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-5 pb-28 lg:px-8 lg:py-7 lg:pb-10 overflow-x-hidden">
          {!isHydrated ? (
            <div className="space-y-5" aria-busy="true" aria-label="Memuat data">
              <Skeleton className="h-44 w-full" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Skeleton className="h-52 w-full" />
                <Skeleton className="h-52 w-full" />
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pathname}
                initial={reduced ? { opacity: 1 } : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, x: 10 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
                }
              >
                {children}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi bawah"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 pointer-events-none"
      >
        <div className="pointer-events-auto mx-auto max-w-md rounded-[22px] glass-surface-elevated px-2 py-1.5 grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition-colors",
                  active ? "text-white" : "text-white/55 hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-active-pill"
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 400, damping: 32 }
                    }
                    className="absolute inset-0 rounded-2xl bg-[#8B5CF6]/28 border border-[#A78BFA]/35 shadow-[0_0_20px_-6px_rgba(139,92,246,0.75)]"
                  />
                )}
                <Icon
                  className={cn(
                    "relative z-10 h-[18px] w-[18px]",
                    active ? "text-[#C4B5FD]" : "text-white/55"
                  )}
                />
                <span className="relative z-10 truncate max-w-full px-0.5">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
