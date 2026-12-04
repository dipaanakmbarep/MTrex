"use client";

import * as React from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const easeOutSmooth = [0.22, 1, 0.36, 1] as const;

export function SplashScreen({ isHydrated }: { isHydrated: boolean }) {
  const reduced = useReducedMotion();
  const [minElapsed, setMinElapsed] = React.useState(false);

  React.useEffect(() => {
    const delay = reduced ? 200 : 1200;
    const timer = setTimeout(() => setMinElapsed(true), delay);
    return () => clearTimeout(timer);
  }, [reduced]);

  const visible = !(isHydrated && minElapsed);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="metrex-splash"
          initial={{ opacity: 1, scale: 1 }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0.15 } }
              : {
                  opacity: 0,
                  scale: 1.03,
                  transition: { duration: 0.42, ease: easeOutSmooth },
                }
          }
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#08070D] px-6 overflow-hidden"
          aria-label="Memuat MeTrex"
        >
          {/* Pulsing ambient violet glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="ambient-glow-orb h-[320px] w-[320px] sm:h-[420px] sm:w-[420px] rounded-full bg-[#8B5CF6]/25 blur-[110px]" />
            <div className="ambient-glow-orb-delayed absolute h-[200px] w-[200px] rounded-full bg-[#A78BFA]/20 blur-[80px]" />
          </div>

          <div className="relative z-10 flex flex-col items-center text-center max-w-xs w-full">
            <motion.div
              initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.5, ease: easeOutSmooth }
              }
              className="flex h-24 w-24 items-center justify-center rounded-[26px] glass-surface-elevated glass-shimmer p-4 shadow-[0_0_50px_-10px_rgba(139,92,246,0.55)]"
            >
              <Image
                src="/metrex.png"
                alt="Logo MeTrex"
                width={64}
                height={64}
                priority
                className="h-16 w-16 object-contain"
              />
            </motion.div>

            <motion.h1
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.48, delay: 0.14, ease: easeOutSmooth }
              }
              className="mt-5 text-2xl font-bold tracking-tight text-white"
            >
              MeTrex
            </motion.h1>

            <motion.p
              initial={reduced ? { opacity: 1 } : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.48, delay: 0.24, ease: easeOutSmooth }
              }
              className="mt-1.5 text-xs sm:text-sm text-[#C4B5FD]/85"
            >
              Know Your Money. Control Your Moves.
            </motion.p>

            {/* Thin violet loading progress bar */}
            <div className="mt-6 h-1 w-44 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={reduced ? { width: "100%" } : { width: "0%" }}
                animate={{ width: "100%" }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { duration: 1.15, ease: easeOutSmooth }
                }
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#A78BFA] to-[#C4B5FD] shadow-[0_0_12px_rgba(167,139,250,0.8)]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
