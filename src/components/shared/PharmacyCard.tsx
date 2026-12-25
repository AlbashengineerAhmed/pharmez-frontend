"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Clock, MapPin, ShieldCheck, Star } from "lucide-react";
import type { Pharmacy } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CurrencyDisplay } from "./CurrencyDisplay";

export function PharmacyCard({ pharmacy }: { pharmacy: Pharmacy }) {
  const { locale } = useAppLocale();
  const t = useTranslations("shared");

  return (
    <div className="flex flex-col justify-between rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#2d5ea8] hover:shadow-xl">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2d5ea8] text-lg font-bold text-white shadow-xs">
            {(locale === "ar" ? pharmacy.nameAr : pharmacy.name).slice(0, 2)}
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            <Badge
              variant={pharmacy.isOpen ? "default" : "secondary"}
              className={pharmacy.isOpen ? "bg-emerald-100 text-emerald-900" : undefined}
            >
              {pharmacy.isOpen ? t("openNow") : t("closed")}
            </Badge>
            {pharmacy.isVerified && (
              <Badge variant="lemon">
                <ShieldCheck className="h-3 w-3 text-[#111827]" />
                {t("verified")}
              </Badge>
            )}
          </div>
        </div>

        <div>
          <Link href={`/pharmacies/${pharmacy.slug}`}>
            <h3 className="text-lg font-bold text-slate-900 transition-colors hover:text-[#2d5ea8]">
              {locale === "ar" ? pharmacy.nameAr : pharmacy.name}
            </h3>
          </Link>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
            {locale === "ar" ? pharmacy.descriptionAr : pharmacy.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
            <Star className="h-3.5 w-3.5 fill-[#ffb000] text-[#ffb000]" />
            {pharmacy.rating.toFixed(1)} ({pharmacy.reviewsCount})
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[#2d5ea8]" />
            {pharmacy.distanceKm} {t("km")} • {pharmacy.city}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#2d5ea8]" />
            {pharmacy.deliveryTimeMinutes} {t("min")}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#e8e4d8] pt-4">
        <div className="text-xs text-slate-500">
          <span>{t("deliveryLabel")} </span>
          <CurrencyDisplay
            amount={pharmacy.deliveryFee}
            className="font-bold text-[#2d5ea8]"
          />
          {pharmacy.codEnabled && (
            <span className="ms-2 rounded-full border border-[#d8d2c3] bg-[#efece4] px-2 py-0.5 text-[10px] font-bold text-slate-900">
              {t("cod")}
            </span>
          )}
        </div>
        <Button asChild size="sm">
          <Link href={`/pharmacies/${pharmacy.slug}`}>
            {t("browseStore")}
          </Link>
        </Button>
      </div>
    </div>
  );
}
