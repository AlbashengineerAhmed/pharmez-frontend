"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { medicinesApi } from "@/services/api";
import { useAppLocale } from "@/providers/LocaleContext";
import { MedicineCard } from "@/components/shared/MedicineCard";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { SearchInput } from "@/components/shared/SearchInput";
import { FilterPanel } from "@/components/shared/FilterPanel";
import { Pagination } from "@/components/shared/Pagination";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function MedicinesCatalogView({
  initialCategorySlug = "all",
  title,
  subtitle,
}: {
  initialCategorySlug?: string;
  title?: string;
  subtitle?: string;
}) {
  const { locale } = useAppLocale();
  const t = useTranslations("catalog");
  const resolvedTitle = title ?? t("medicinesTitle");
  const resolvedSubtitle = subtitle ?? t("medicinesSubtitle");
  const [search, setSearch] = useState("");
  const [categorySlug, setCategorySlug] = useState(initialCategorySlug);
  const [brandId, setBrandId] = useState("all");
  const [rxOnly, setRxOnly] = useState<"all" | "rx" | "otc">("all");
  const [sort, setSort] = useState<"featured" | "price_asc" | "price_desc" | "rating">(
    "featured"
  );
  const [page, setPage] = useState(1);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => medicinesApi.listCategories(),
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: () => medicinesApi.listBrands(),
  });

  const { data: medicines = [], isLoading } = useQuery({
    queryKey: ["medicines", search, categorySlug, brandId, rxOnly, sort],
    queryFn: () =>
      medicinesApi.listMedicines({
        search,
        categorySlug,
        brandId,
        rxOnly,
        sort,
      }),
  });

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(medicines.length / pageSize));
  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize;
    return medicines.slice(start, start + pageSize);
  }, [medicines, page]);

  const handleReset = () => {
    setSearch("");
    setCategorySlug(initialCategorySlug);
    setBrandId("all");
    setRxOnly("all");
    setSort("featured");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-[1640px] space-y-8 px-4 py-4 sm:px-6 lg:px-10">
      <PharmezSubBanner
        title={resolvedTitle}
        subtitle={resolvedSubtitle}
        breadcrumbs={[{ label: t("homeBreadcrumb"), href: "/home" }, { label: resolvedTitle }]}
      />

      <FilterPanel onReset={handleReset}>
        <SearchInput
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder={t("searchPlaceholder")}
          className="w-full sm:w-72"
        />

        <Select
          value={categorySlug}
          onValueChange={(val) => {
            setCategorySlug(val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder={t("categoryPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allCategories")}</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.slug}>
                {locale === "ar" ? c.nameAr : c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={brandId}
          onValueChange={(val) => {
            setBrandId(val);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder={t("brandPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allBrands")}</SelectItem>
            {brands.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {locale === "ar" ? b.nameAr : b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={rxOnly}
          onValueChange={(val) => {
            setRxOnly(val as "all" | "rx" | "otc");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allTypes")}</SelectItem>
            <SelectItem value="otc">{t("otcOnly")}</SelectItem>
            <SelectItem value="rx">{t("rxRequired")}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={sort}
          onValueChange={(val) => setSort(val as typeof sort)}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="featured">{t("featuredFirst")}</SelectItem>
            <SelectItem value="price_asc">{t("priceLowHigh")}</SelectItem>
            <SelectItem value="price_desc">{t("priceHighLow")}</SelectItem>
            <SelectItem value="rating">{t("highestRated")}</SelectItem>
          </SelectContent>
        </Select>
      </FilterPanel>

      {isLoading ? (
        <LoadingSkeleton variant="cards" count={8} />
      ) : paginated.length === 0 ? (
        <EmptyState
          title={t("noMedicinesTitle")}
          description={t("noMedicinesDesc")}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {paginated.map((med) => (
              <MedicineCard key={med.id} medicine={med} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
