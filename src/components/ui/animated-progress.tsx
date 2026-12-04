"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

const easeOutSmooth = [0.22, 1, 0.36, 1] as const;

export function AnimatedProgressBar({
  value,
  className,
  barClassName,
}: {
  value: number;
  className?: string;
  barClassName?: string;
}) {
  const reduced = useReducedMotion();
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));

  return (
    <div
      className={cn(
        "relative h-2.5 w-full overflow-hidden rounded-full bg-white/10",
        className
      )}
    >
      <motion.div
        initial={reduced ? { width: `${clamped}%` } : { width: "0%" }}
        animate={{ width: `${clamped}%` }}
        transition={
          reduced
            ? { duration: 0 }
            : { duration: 0.9, ease: easeOutSmooth }
        }
        className={cn(
          "relative h-full overflow-hidden rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#A78BFA] to-[#34D399]",
          barClassName
        )}
      >
        {!reduced && clamped > 0 && (
          <span
            aria-hidden="true"
            className="progress-sheen absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent"
          />
        )}
        {clamped > 2 && (
          <span
            aria-hidden="true"
            className="absolute right-0 top-0 bottom-0 w-2 bg-white/60 blur-[2px]"
          />
        )}
      </motion.div>
    </div>
  );
}
