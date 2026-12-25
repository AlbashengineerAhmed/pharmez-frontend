import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-bold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2d5ea8] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#2d5ea8] text-white hover:bg-[#ffb000] hover:text-[#111827] shadow-sm",
        secondary:
          "bg-[#ffb000] text-[#111827] hover:bg-[#2d5ea8] hover:text-white shadow-sm",
        outline:
          "border-2 border-[#2d5ea8] bg-white text-[#2d5ea8] hover:bg-[#2d5ea8] hover:text-white hover:border-[#2d5ea8]",
        ghost: "text-slate-700 hover:bg-[#efece4] hover:text-[#2d5ea8]",
        destructive:
          "bg-rose-600 text-white hover:bg-rose-700 shadow-sm",
        soft: "bg-[#2d5ea8]/10 text-[#2d5ea8] hover:bg-[#2d5ea8] hover:text-white",
      },
      size: {
        default: "h-11 px-6 py-2",
        sm: "h-9 px-4 text-xs",
        lg: "h-[58px] px-8 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
