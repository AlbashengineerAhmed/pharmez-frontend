"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { pharmaciesApi } from "@/services/api";
import { PharmacyCard } from "@/components/shared/PharmacyCard";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { SearchInput } from "@/components/shared/SearchInput";
import { FilterPanel } from "@/components/shared/FilterPanel";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function PharmaciesListView() {
  const t = useTranslations("pharmaciesPage");
  const [search, setSearch] = useState("");
  const [governorate, setGovernorate] = useState("all");
  const [openOnly, setOpenOnly] = useState(false);

  const { data: pharmacies = [], isLoading } = useQuery({
    queryKey: ["pharmacies", search, governorate, openOnly],
    queryFn: () =>
      pharmaciesApi.listPharmacies({ search, governorate, openOnly }),
  });

  return (
    <div className="mx-auto max-w-[1640px] space-y-8 px-4 py-4 sm:px-6 lg:px-10">
      <PharmezSubBanner
        title={t("title")}
        subtitle={t("subtitle")}
        breadcrumbs={[{ label: t("homeBreadcrumb"), href: "/home" }, { label: t("pharmaciesBreadcrumb") }]}
      />

      <FilterPanel
        onReset={() => {
          setSearch("");
          setGovernorate("all");
          setOpenOnly(false);
        }}
      >
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("searchPlaceholder")}
          className="w-full sm:w-72"
        />

        <Select value={governorate} onValueChange={setGovernorate}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder={t("governoratePlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allGovernorates")}</SelectItem>
            <SelectItem value="Cairo">{t("cairo")}</SelectItem>
            <SelectItem value="Giza">{t("giza")}</SelectItem>
            <SelectItem value="Alexandria">{t("alexandria")}</SelectItem>
          </SelectContent>
        </Select>

        <label className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer">
          <Switch checked={openOnly} onCheckedChange={setOpenOnly} />
          <span>{t("openNowOnly")}</span>
        </label>
      </FilterPanel>

      {isLoading ? (
        <LoadingSkeleton variant="cards" count={4} />
      ) : pharmacies.length === 0 ? (
        <EmptyState
          title={t("noPharmaciesTitle")}
          description={t("noPharmaciesDesc")}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {pharmacies.map((ph) => (
            <PharmacyCard key={ph.id} pharmacy={ph} />
          ))}
        </div>
      )}
    </div>
  );
}
