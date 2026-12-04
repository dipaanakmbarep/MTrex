import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]",
        success: "border-[#34D399]/35 bg-[#34D399]/15 text-[#34D399]",
        danger: "border-[#FB7185]/35 bg-[#FB7185]/15 text-[#FB7185]",
        warning: "border-amber-400/35 bg-amber-400/15 text-amber-300",
        neutral: "border-white/15 bg-white/[0.06] text-white/80",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
