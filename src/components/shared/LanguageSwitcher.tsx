"use client";

import { useTranslations } from "next-intl";
import { Globe } from "lucide-react";
import { useAppLocale } from "@/providers/LocaleContext";
import { cn } from "@/utils/cn";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, switchLocale } = useAppLocale();
  const t = useTranslations("shared");
  const nextLocale = locale === "en" ? "ar" : "en";

  return (
    <button
      type="button"
      onClick={() => switchLocale(nextLocale)}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-[#d8d2c3] bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs transition-colors hover:border-[#2d5ea8] hover:text-[#2d5ea8] cursor-pointer",
        className
      )}
      aria-label={t("switchLanguageAria")}
    >
      <Globe className="h-3.5 w-3.5 text-[#2d5ea8]" />
      <span>{locale === "en" ? "العربية" : "EN"}</span>
    </button>
  );
}
