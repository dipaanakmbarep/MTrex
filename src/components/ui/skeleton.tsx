import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-[22px] glass-surface glass-shimmer bg-[#15121F]/65 border border-white/10",
        className
      )}
    />
  );
}
