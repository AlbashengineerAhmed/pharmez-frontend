import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#2d5ea8]/12 text-[#2d5ea8]",
        secondary: "bg-[#efece4] text-slate-800",
        warning: "bg-[#ffb000]/20 text-[#9a6700]",
        destructive: "bg-rose-100 text-rose-800",
        info: "bg-[#2d5ea8]/10 text-[#1d427c]",
        lemon: "bg-[#ffb000] text-[#111827]",
        outline: "border border-[#dfdacd] text-slate-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
  VariantProps<typeof badgeVariants> { }

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
