"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";
import { formatIDR, safeNumber } from "@/lib/accounting";

export interface CountUpNumberProps {
  value: number;
  durationMs?: number;
  decimals?: number;
  className?: string;
  formatter?: (val: number) => string;
}

export function CountUpNumber({
  value,
  durationMs = 950,
  decimals = 0,
  className,
  formatter = formatIDR,
}: CountUpNumberProps) {
  const safeValue = safeNumber(value);
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = React.useState(0);
  // Updated strictly inside rAF so Strict Mode cleanup or rapid prop changes
  // never advance the ref ahead of displayValue and trap the UI at 0.
  const displayedRef = React.useRef(0);

  React.useEffect(() => {
    const target = safeValue;
    const startValue = displayedRef.current;

    if (prefersReducedMotion || durationMs <= 0 || startValue === target) {
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const factor = Math.pow(10, decimals);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next =
        t < 1
          ? Math.round((startValue + (target - startValue) * eased) * factor) /
            factor
          : target;

      displayedRef.current = next;
      setDisplayValue(next);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [safeValue, durationMs, decimals, prefersReducedMotion]);

  const renderedValue =
    prefersReducedMotion || durationMs <= 0 ? safeValue : displayValue;
  return <span className={className}>{formatter(renderedValue)}</span>;
}
