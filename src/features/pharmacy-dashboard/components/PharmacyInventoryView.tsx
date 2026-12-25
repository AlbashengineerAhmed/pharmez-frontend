"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes, Edit3, History } from "lucide-react";
import { toast } from "sonner";
import { inventoryApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import type { InventoryItem } from "@/types";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { daysUntil, formatDate, formatDateTime } from "@/utils/date";

export function PharmacyInventoryView({
  mode = "all",
}: {
  mode?: "all" | "low-stock" | "expiring";
}) {
  const t = useTranslations("pharmacyPortal.inventory");
  const { locale } = useAppLocale();
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");
  const queryClient = useQueryClient();

  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [batchItem, setBatchItem] = useState<InventoryItem | null>(null);
  const [price, setPrice] = useState(0);
  const [qty, setQty] = useState(0);
  const [reason, setReason] = useState(() => t("defaultAdjustmentReason"));

  const getMedName = (item?: InventoryItem | null) =>
    !item
      ? ""
      : locale === "ar"
        ? item.medicineNameAr || item.medicineName
        : item.medicineName;

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["inventory", mode, pharmacyId],
    queryFn: () => {
      if (mode === "low-stock") return inventoryApi.listLowStock(pharmacyId);
      if (mode === "expiring") return inventoryApi.listExpiring(pharmacyId, 60);
      return inventoryApi.listInventory(pharmacyId);
    },
    enabled: Boolean(pharmacyId),
  });

  const { data: movements = [] } = useQuery({
    queryKey: ["inventory-movements", pharmacyId],
    queryFn: () => inventoryApi.listMovements(pharmacyId),
    enabled: Boolean(pharmacyId),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      inventoryApi.updateInventoryItem(pharmacyId, editingItem!.id, {
        sellingPrice: Number(price),
        availableQuantity: Number(qty),
        currentQuantity: editingItem!.availableQuantity,
        reason,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-movements"] });
      setEditingItem(null);
      toast.success(t("inventoryUpdatedToast"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("inventoryUpdateError"));
    },
  });

  const columns: DataTableColumn<InventoryItem>[] = [
    {
      key: "medicine",
      header: t("colMedicine"),
      cell: (row) => (
        <div>
          <p className="font-bold text-slate-900">{getMedName(row)}</p>
          <p className="text-xs text-slate-500">
            {t("skuCategoryMeta", { sku: row.sku, category: row.categoryName })}
          </p>
        </div>
      ),
      exportValue: (r) => getMedName(r),
    },
    {
      key: "price",
      header: t("colSellingPrice"),
      cell: (row) => (
        <CurrencyDisplay amount={row.sellingPrice} className="font-bold" />
      ),
      exportValue: (r) => r.sellingPrice,
    },
    {
      key: "qty",
      header: t("colAvailableQty"),
      cell: (row) => {
        const isLow = row.availableQuantity <= row.lowStockThreshold;
        return (
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">
              {row.availableQuantity}
            </span>
            {isLow && (
              <StatusBadge
                status="pending"
                labelOverride={t("lowStockBadge")}
              />
            )}
          </div>
        );
      },
      exportValue: (r) => r.availableQuantity,
    },
    {
      key: "expiry",
      header: t("colNearestExpiry"),
      cell: (row) => {
        const days = daysUntil(row.nearestExpiryDate);
        return (
          <div className="text-xs">
            <p className="font-semibold text-slate-800">
              {formatDate(row.nearestExpiryDate, locale)}
            </p>
            <p
              className={
                days <= 30 ? "text-rose-600 font-bold" : "text-slate-500"
              }
            >
              {t("daysLeft", { days })}
            </p>
          </div>
        );
      },
    },
    {
      key: "actions",
      header: t("colActions"),
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditingItem(row);
              setPrice(row.sellingPrice);
              setQty(row.availableQuantity);
              setReason(t("defaultAdjustmentReason"));
            }}
          >
            <Edit3 className="h-3.5 w-3.5" />
            {t("edit")}
          </Button>
          <Button
            size="sm"
            variant="soft"
            onClick={() => setBatchItem(row)}
          >
            <Boxes className="h-3.5 w-3.5" />
            {t("batchesCount", { count: row.batches.length })}
          </Button>
        </div>
      ),
    },
  ];

  const heading =
    mode === "low-stock"
      ? t("titleLowStock")
      : mode === "expiring"
        ? t("titleExpiring")
        : t("titleAll");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{heading}</h2>
        <p className="text-sm text-slate-500">{t("subtitle")}</p>
      </div>

      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">
            {t("tabInventoryItems", { count: items.length })}
          </TabsTrigger>
          <TabsTrigger value="movements">
            <History className="me-1.5 h-3.5 w-3.5" />
            {t("tabMovementHistory", { count: movements.length })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stock" className="pt-4">
          <DataTable
            data={items}
            columns={columns}
            rowKey={(r) => r.id}
            isLoading={isLoading}
            exportFilename={`pharmacy-inventory-${mode}`}
          />
        </TabsContent>

        <TabsContent value="movements" className="pt-4">
          <DataTable
            data={movements}
            rowKey={(m) => m.id}
            columns={[
              { key: "med", header: t("colMedicine"), cell: (m) => m.medicineName },
              { key: "batch", header: t("colBatch"), cell: (m) => m.batchNumber },
              {
                key: "type",
                header: t("colType"),
                cell: (m) => (
                  <StatusBadge
                    status={m.type}
                    labelOverride={t(`movementTypes.${m.type}`)}
                  />
                ),
              },
              {
                key: "delta",
                header: t("colDelta"),
                cell: (m) => (
                  <span
                    className={
                      m.quantityDelta > 0
                        ? "font-bold text-emerald-700"
                        : "font-bold text-rose-600"
                    }
                  >
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </span>
                ),
              },
              { key: "reason", header: t("colReason"), cell: (m) => m.reason },
              {
                key: "date",
                header: t("colTimestamp"),
                cell: (m) => formatDateTime(m.createdAt, locale),
              },
            ]}
          />
        </TabsContent>
      </Tabs>

      {/* Edit Price & Quantity Dialog */}
      <Dialog
        open={Boolean(editingItem)}
        onOpenChange={(open) => !open && setEditingItem(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("editDialogTitle", { name: getMedName(editingItem) })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <FormField label={t("sellingPriceLabel")} required>
              <Input
                type="number"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </FormField>
            <FormField label={t("availableQtyLabel")} required>
              <Input
                type="number"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              />
            </FormField>
            <FormField label={t("adjustmentNoteLabel")}>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>
              {t("cancel")}
            </Button>
            <Button
              disabled={updateMutation.isPending}
              onClick={() => updateMutation.mutate()}
            >
              {t("saveChanges")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Batch Management Modal */}
      <Dialog
        open={Boolean(batchItem)}
        onOpenChange={(open) => !open && setBatchItem(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {t("batchesDialogTitle", { name: getMedName(batchItem) })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {batchItem?.batches.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {t("batchNumberLabel", { number: b.batchNumber })}
                  </p>
                  <p className="text-xs text-slate-500">
                    {t("batchExpiresMeta", {
                      date: formatDate(b.expiryDate, locale),
                    })}{" "}
                    <CurrencyDisplay amount={b.costPrice} />
                  </p>
                </div>
                <span className="rounded-full border border-[#b9cef0] bg-[#eaf0fa] px-3 py-1 text-xs font-bold text-[#13294e]">
                  {t("unitsCount", { count: b.quantity })}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
