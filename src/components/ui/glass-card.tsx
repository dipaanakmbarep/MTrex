import * as React from "react";
import { cn } from "@/lib/utils";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  shimmer?: boolean;
  elevated?: boolean;
  interactive?: boolean;
}

export function GlassCard({
  className,
  shimmer = false,
  elevated = false,
  interactive = false,
  children,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={cn(
        "rounded-[22px] p-5 transition-all duration-200",
        elevated ? "glass-surface-elevated" : "glass-surface",
        interactive &&
          "hover:border-[#A78BFA]/40 hover:shadow-[0_0_28px_-10px_rgba(139,92,246,0.45)]",
        shimmer && "glass-shimmer",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
