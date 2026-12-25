"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { medicinesApi } from "@/services/api";
import type { Medicine } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { FormField } from "@/components/shared/FormField";
import { ImageUploader } from "@/components/shared/ImageUploader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AdminMedicinesView() {
  const t = useTranslations("adminPortal.medicines");
  const tCommon = useTranslations("common");
  const tShared = useTranslations("shared");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [sku, setSku] = useState("PHZ-NEW-101");
  const [activeIngredient, setActiveIngredient] = useState("");
  const [packSize, setPackSize] = useState(t("defaultPackSize"));
  const [basePrice, setBasePrice] = useState(120);
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [requiresRx, setRequiresRx] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  const { data: medicines = [], isLoading } = useQuery({
    queryKey: ["admin-medicines"],
    queryFn: () => medicinesApi.listMedicines(),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => medicinesApi.listCategories(),
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: () => medicinesApi.listBrands(),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      const cat = categories.find((c) => c.id === categoryId) ?? categories[0];
      const brand = brands.find((b) => b.id === brandId) ?? brands[0];
      return medicinesApi.createMedicine({
        sku,
        name,
        nameAr: nameAr || name,
        genericName: activeIngredient || name,
        activeIngredient: activeIngredient || name,
        dosageForm: "Tablet",
        packSize,
        description: `${name} (${activeIngredient})`,
        descriptionAr: nameAr || name,
        usageInstructions: "Use as directed by pharmacist or physician.",
        usageInstructionsAr: "يُستخدم حسب إرشادات الطبيب أو الصيدلي.",
        warnings: "Keep out of reach of children.",
        warningsAr: "يُحفظ بعيداً عن متناول الأطفال.",
        categoryId: cat.id,
        categorySlug: cat.slug,
        categoryName: cat.name,
        categoryNameAr: cat.nameAr,
        brandId: brand.id,
        brandName: brand.name,
        requiresPrescription: requiresRx,
        isFeatured: true,
        basePrice: Number(basePrice),
        imageTone: "#efece4",
        imageUrl,
      });
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["admin-medicines"] });
      queryClient.invalidateQueries({ queryKey: ["medicines"] });
      setOpen(false);
      setName("");
      setNameAr("");
      const displayName = locale === "ar" && created.nameAr ? created.nameAr : created.name;
      toast.success(t("addedToast", { name: displayName }));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("addError"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => medicinesApi.deleteMedicine(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-medicines"] });
      setDeleteId(null);
      toast.success(t("deletedToast"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("deleteError"));
    },
  });

  const columns: DataTableColumn<Medicine>[] = [
    {
      key: "name",
      header: t("colMedicine"),
      cell: (m) => (
        <div>
          <p className="font-bold text-slate-900">
            {locale === "ar" && m.nameAr ? m.nameAr : m.name}
          </p>
          <p className="text-xs text-slate-500">
            {m.sku} • {m.activeIngredient}
          </p>
        </div>
      ),
      exportValue: (m) => (locale === "ar" && m.nameAr ? m.nameAr : m.name),
    },
    {
      key: "cat",
      header: t("colCategory"),
      cell: (m) => (locale === "ar" && m.categoryNameAr ? m.categoryNameAr : m.categoryName),
    },
    { key: "brand", header: t("colBrand"), cell: (m) => m.brandName },
    {
      key: "rx",
      header: t("colType"),
      cell: (m) => (
        <Badge variant={m.requiresPrescription ? "warning" : "default"}>
          {m.requiresPrescription ? tShared("rx") : tShared("otc")}
        </Badge>
      ),
    },
    {
      key: "price",
      header: t("colRefPrice"),
      cell: (m) => <CurrencyDisplay amount={m.basePrice} className="font-bold" />,
    },
    {
      key: "actions",
      header: tCommon("actions"),
      cell: (m) => (
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setDeleteId(m.id)}
          aria-label={t("deleteAria")}
        >
          <Trash2 className="h-4 w-4 text-rose-600" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {t("title")}
          </h2>
          <p className="text-sm text-slate-500">
            {t("subtitle")}
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              {t("addMedicine")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>{t("dialogTitle")}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-2 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <ImageUploader
                  label={t("imageLabel")}
                  value={imageUrl}
                  onChange={setImageUrl}
                />
              </div>
              <FormField label={t("englishNameLabel")} required>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormField label={t("arabicNameLabel")}>
                <Input value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
              </FormField>
              <FormField label={t("activeIngredientLabel")} required>
                <Input
                  value={activeIngredient}
                  onChange={(e) => setActiveIngredient(e.target.value)}
                />
              </FormField>
              <FormField label={t("skuLabel")} required>
                <Input value={sku} onChange={(e) => setSku(e.target.value)} />
              </FormField>
              <FormField label={t("categoryLabel")}>
                <Select value={categoryId || categories[0]?.id || ""} onValueChange={setCategoryId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {locale === "ar" && c.nameAr ? c.nameAr : c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label={t("brandLabel")}>
                <Select value={brandId || brands[0]?.id || ""} onValueChange={setBrandId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {brands.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {locale === "ar" && b.nameAr ? b.nameAr : b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label={t("packSizeLabel")}>
                <Input value={packSize} onChange={(e) => setPackSize(e.target.value)} />
              </FormField>
              <FormField label={t("refPriceLabel")}>
                <Input
                  type="number"
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                />
              </FormField>
              <label className="sm:col-span-2 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold">
                <span>{t("requiresRxLabel")}</span>
                <Switch checked={requiresRx} onCheckedChange={setRequiresRx} />
              </label>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                {tCommon("cancel")}
              </Button>
              <Button
                disabled={!name.trim() || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                {t("saveMedicine")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        data={medicines}
        columns={columns}
        rowKey={(m) => m.id}
        isLoading={isLoading}
        exportFilename="master-medicines"
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title={t("deleteConfirmTitle")}
        description={t("deleteConfirmDesc")}
        destructive
        onConfirm={() => {
          if (deleteId) deleteMutation.mutate(deleteId);
        }}
      />
    </div>
  );
}
