"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { medicinesApi } from "@/services/api";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AdminCategoriesView() {
  const t = useTranslations("adminPortal.categoriesBrands");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [description, setDescription] = useState("");

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => medicinesApi.listCategories(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      medicinesApi.createCategory({
        name,
        nameAr: nameAr || name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: description || name,
        descriptionAr: description || nameAr || name,
        iconName: "Sparkles",
        accentColor: "#efece4",
        isActive: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setOpen(false);
      setName("");
      setNameAr("");
      toast.success(t("categoryCreatedToast"));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t("categoriesTitle")}</h2>
          <p className="text-sm text-slate-500">{t("categoriesSubtitle")}</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" />{t("addCategory")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{t("createCategoryTitle")}</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2">
              <FormField label={t("nameEnLabel")} required>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormField label={t("nameArLabel")}>
                <Input value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
              </FormField>
              <FormField label={t("descriptionLabel")}>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </FormField>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>{tCommon("cancel")}</Button>
              <Button disabled={!name.trim()} onClick={() => createMutation.mutate()}>
                {t("createBtn")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        data={categories}
        rowKey={(c) => c.id}
        isLoading={isLoading}
        columns={[
          { key: "name", header: t("colCategoryEn"), cell: (c) => c.name },
          { key: "nameAr", header: t("colArabicName"), cell: (c) => c.nameAr },
          { key: "slug", header: t("colSlug"), cell: (c) => c.slug },
          { key: "count", header: t("colMedicines"), cell: (c) => c.medicinesCount },
          {
            key: "status",
            header: tCommon("status"),
            cell: (c) => <StatusBadge status={c.isActive ? "active" : "suspended"} />,
          },
        ]}
      />
    </div>
  );
}

export function AdminBrandsView() {
  const t = useTranslations("adminPortal.categoriesBrands");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [country, setCountry] = useState(t("defaultCountry"));

  const { data: brands = [], isLoading } = useQuery({
    queryKey: ["brands"],
    queryFn: () => medicinesApi.listBrands(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      medicinesApi.createBrand({
        name,
        nameAr: nameAr || name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        country,
        isActive: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["brands"] });
      setOpen(false);
      setName("");
      toast.success(t("brandAddedToast"));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t("brandsTitle")}</h2>
          <p className="text-sm text-slate-500">{t("brandsSubtitle")}</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" />{t("addBrand")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{t("createBrandTitle")}</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2">
              <FormField label={t("brandNameEnLabel")} required>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormField label={t("brandNameArLabel")}>
                <Input value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
              </FormField>
              <FormField label={t("countryLabel")}>
                <Input value={country} onChange={(e) => setCountry(e.target.value)} />
              </FormField>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>{tCommon("cancel")}</Button>
              <Button disabled={!name.trim()} onClick={() => createMutation.mutate()}>
                {t("createBtn")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        data={brands}
        rowKey={(b) => b.id}
        isLoading={isLoading}
        columns={[
          { key: "name", header: t("colBrand"), cell: (b) => b.name },
          { key: "nameAr", header: t("colArabic"), cell: (b) => b.nameAr },
          { key: "country", header: t("colCountry"), cell: (b) => b.country },
          {
            key: "status",
            header: tCommon("status"),
            cell: (b) => <StatusBadge status={b.isActive ? "active" : "suspended"} />,
          },
        ]}
      />
    </div>
  );
}
