"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { medicinesApi, pharmaciesApi } from "@/services/api";
import { SearchInput } from "@/components/shared/SearchInput";
import { MedicineCard } from "@/components/shared/MedicineCard";
import { PharmacyCard } from "@/components/shared/PharmacyCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function SearchView() {
  const t = useTranslations("catalog");
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  const { data: medicines = [] } = useQuery({
    queryKey: ["medicines", "search", query],
    queryFn: () => medicinesApi.listMedicines({ search: query }),
  });

  const { data: pharmacies = [] } = useQuery({
    queryKey: ["pharmacies", "search", query],
    queryFn: () => pharmaciesApi.listPharmacies({ search: query }),
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("globalSearchTitle")}
        subtitle={t("globalSearchSubtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("searchBreadcrumb") },
        ]}
      />
      <div className="rounded-[30px] border border-[#d8d2c3] bg-[#efece4] px-6 py-5">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder={t("globalSearchPlaceholder")}
          className="max-w-2xl"
        />
      </div>

      <Tabs defaultValue="medicines">
        <TabsList>
          <TabsTrigger value="medicines">
            {t("medicinesTab", { count: medicines.length })}
          </TabsTrigger>
          <TabsTrigger value="pharmacies">
            {t("pharmaciesTab", { count: pharmacies.length })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="medicines" className="pt-4">
          {medicines.length === 0 ? (
            <EmptyState
              title={t("noMatchingMedicines")}
              description={t("noMatchingMedicinesDesc")}
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {medicines.map((m) => (
                <MedicineCard key={m.id} medicine={m} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="pharmacies" className="pt-4">
          {pharmacies.length === 0 ? (
            <EmptyState
              title={t("noMatchingPharmacies")}
              description={t("noMatchingPharmaciesDesc")}
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {pharmacies.map((ph) => (
                <PharmacyCard key={ph.id} pharmacy={ph} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
