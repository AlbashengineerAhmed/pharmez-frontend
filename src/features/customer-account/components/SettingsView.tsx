"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useAppLocale } from "@/providers/LocaleContext";
import { usePreferencesStore } from "@/stores/preferences.store";
import type { SupportedCurrency } from "@/utils/currency";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SettingsView() {
  const t = useTranslations("account");
  const { locale, switchLocale } = useAppLocale();
  const currency = usePreferencesStore((s) => s.currency);
  const setCurrency = usePreferencesStore((s) => s.setCurrency);
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [promoAlerts, setPromoAlerts] = useState(true);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("settingsTitle")}
        subtitle={t("settingsSubtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("settingsBreadcrumb") },
        ]}
      />

      <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <h2 className="font-bold text-slate-900">{t("languageDirTitle")}</h2>
            <p className="text-xs text-slate-500">
              {t("languageDirDesc")}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={locale === "en" ? "default" : "outline"}
              onClick={() => switchLocale("en")}
            >
              English (LTR)
            </Button>
            <Button
              size="sm"
              variant={locale === "ar" ? "default" : "outline"}
              onClick={() => switchLocale("ar")}
            >
              العربية (RTL)
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <h2 className="font-bold text-slate-900">{t("displayCurrencyTitle")}</h2>
            <p className="text-xs text-slate-500">
              {t("displayCurrencyDesc")}
            </p>
          </div>
          <Select
            value={currency}
            onValueChange={(val) => {
              setCurrency(val as SupportedCurrency);
              toast.success(t("currencyUpdated", { val }));
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EGP">EGP (ج.م)</SelectItem>
              <SelectItem value="USD">USD ($)</SelectItem>
              <SelectItem value="SAR">SAR (ر.س)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900">{t("orderAlertsTitle")}</p>
              <p className="text-xs text-slate-500">{t("orderAlertsDesc")}</p>
            </div>
            <Switch checked={orderAlerts} onCheckedChange={setOrderAlerts} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900">{t("promoAlertsTitle")}</p>
              <p className="text-xs text-slate-500">{t("promoAlertsDesc")}</p>
            </div>
            <Switch checked={promoAlerts} onCheckedChange={setPromoAlerts} />
          </div>
        </div>

        <Button
          type="button"
          onClick={() => toast.success(t("preferencesSaved"))}
        >
          {t("saveSettings")}
        </Button>
      </div>
    </div>
  );
}
