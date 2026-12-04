"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export function TopProgressBar({ isSyncing }: { isSyncing: boolean }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [routeLoading, setRouteLoading] = React.useState(false);
  const firstRenderRef = React.useRef(true);

  React.useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }

    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    const rafId = requestAnimationFrame(() => {
      setRouteLoading(true);
      finishTimer = setTimeout(() => {
        setRouteLoading(false);
      }, reduced ? 120 : 420);
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (finishTimer) clearTimeout(finishTimer);
    };
  }, [pathname, reduced]);

  const active = routeLoading || isSyncing;

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="top-progress-bar"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          aria-hidden="true"
          className="fixed top-0 inset-x-0 z-[80] h-[3px] pointer-events-none overflow-hidden bg-[#8B5CF6]/15"
        >
          <motion.div
            initial={reduced ? { width: "100%" } : { width: "12%" }}
            animate={
              isSyncing && !routeLoading
                ? reduced
                  ? { width: "100%" }
                  : { width: ["18%", "76%", "92%"] }
                : { width: "100%" }
            }
            transition={
              isSyncing && !routeLoading
                ? {
                    duration: 1.6,
                    repeat: Infinity,
                    repeatType: "reverse",
                    ease: "easeInOut",
                  }
                : { duration: reduced ? 0.1 : 0.38, ease: [0.22, 1, 0.36, 1] }
            }
            className="h-full bg-gradient-to-r from-[#8B5CF6] via-[#A78BFA] to-[#C4B5FD] shadow-[0_0_12px_rgba(167,139,250,0.9)]"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
