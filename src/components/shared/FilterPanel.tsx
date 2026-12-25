"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/utils/cn";

export function FilterPanel({
  title,
  onReset,
  children,
  className,
}: {
  title?: string;
  onReset?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const t = useTranslations("shared");

  return (
    <div
      className={cn(
        "rounded-3xl border border-[#e2ddd0] bg-[#efece4]/55 p-4",
        className
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#2d5ea8]" />
          <span>{title ?? t("filtersTitle")}</span>
        </div>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-[#2d5ea8] hover:underline cursor-pointer"
          >
            {t("reset")}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}
