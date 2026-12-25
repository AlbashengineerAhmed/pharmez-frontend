"use client";

import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { pharmaciesApi } from "@/services/api";
import type { Pharmacy } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Button } from "@/components/ui/button";

export function AdminPharmaciesView() {
  const t = useTranslations("adminPortal.pharmacies");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();

  const { data: pharmacies = [], isLoading } = useQuery({
    queryKey: ["admin-pharmacies"],
    queryFn: () => pharmaciesApi.listPharmacies({ adminView: true }),
  });

  const toggleStatus = useMutation({
    mutationFn: (ph: Pharmacy) =>
      pharmaciesApi.updatePharmacyProfile(ph.id, {
        status: ph.status === "active" ? "suspended" : "active",
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-pharmacies"] });
      const displayName = locale === "ar" && updated.nameAr ? updated.nameAr : updated.name;
      toast.success(
        t("statusUpdatedToast", {
          name: displayName,
          status: tStatus(updated.status),
        })
      );
    },
    onError: (err: Error) => {
      toast.error(err.message || t("statusUpdateError"));
    },
  });

  const columns: DataTableColumn<Pharmacy>[] = [
    {
      key: "name",
      header: t("colPharmacy"),
      cell: (p) => (
        <div>
          <p className="flex items-center gap-1.5 font-bold text-slate-900">
            {locale === "ar" && p.nameAr ? p.nameAr : p.name}
            {p.isVerified && <ShieldCheck className="h-4 w-4 text-[#2d5ea8]" />}
          </p>
          <p className="text-xs text-slate-500">
            {p.city}, {p.governorate} • {p.licenseNumber}
          </p>
        </div>
      ),
      exportValue: (p) => (locale === "ar" && p.nameAr ? p.nameAr : p.name),
    },
    {
      key: "fee",
      header: t("colDeliveryFee"),
      cell: (p) => <CurrencyDisplay amount={p.deliveryFee} />,
    },
    {
      key: "rating",
      header: t("colRating"),
      cell: (p) => `${p.rating.toFixed(1)} (${p.reviewsCount})`,
    },
    {
      key: "status",
      header: tCommon("status"),
      cell: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: "actions",
      header: tCommon("actions"),
      cell: (p) => (
        <Button
          size="sm"
          variant={p.status === "active" ? "destructive" : "default"}
          onClick={() => toggleStatus.mutate(p)}
        >
          {p.status === "active" ? t("suspend") : t("activate")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("title")}</h2>
        <p className="text-sm text-slate-500">
          {t("subtitle")}
        </p>
      </div>
      <DataTable
        data={pharmacies}
        columns={columns}
        rowKey={(p) => p.id}
        isLoading={isLoading}
        exportFilename="pharmez-pharmacies"
      />
    </div>
  );
}
