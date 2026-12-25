"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { inventoryApi, medicinesApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import type { Medicine } from "@/types";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { FormField } from "@/components/shared/FormField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function PharmacyCatalogBrowserView() {
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");
  const queryClient = useQueryClient();

  const [selectedMed, setSelectedMed] = useState<Medicine | null>(null);
  const [sellingPrice, setSellingPrice] = useState(100);
  const [costPrice, setCostPrice] = useState(75);
  const [quantity, setQuantity] = useState(25);
  const [batchNumber, setBatchNumber] = useState("PHZ-B26");
  const [expiryDate, setExpiryDate] = useState("2027-06-30");

  const { data: medicines = [], isLoading } = useQuery({
    queryKey: ["medicines", "global"],
    queryFn: () => medicinesApi.listMedicines(),
  });

  const addMutation = useMutation({
    mutationFn: () => {
      if (!pharmacyId) throw new Error("Pharmacy profile not linked to your account");
      return inventoryApi.addMedicineToInventory(pharmacyId, {
        medicineId: selectedMed!.id,
        sellingPrice: Number(sellingPrice),
        costPrice: Number(costPrice),
        quantity: Number(quantity),
        batchNumber,
        expiryDate: new Date(expiryDate).toISOString(),
      });
    },
    onSuccess: (item) => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setSelectedMed(null);
      toast.success(`${item.medicineName} added to pharmacy inventory!`);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to add medicine to inventory");
    },
  });

  const columns: DataTableColumn<Medicine>[] = [
    {
      key: "name",
      header: "Medicine",
      cell: (row) => (
        <div>
          <p className="font-bold text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-500">
            {row.activeIngredient} • {row.packSize}
          </p>
        </div>
      ),
      exportValue: (r) => r.name,
    },
    {
      key: "category",
      header: "Category",
      cell: (row) => row.categoryName,
      exportValue: (r) => r.categoryName,
    },
    {
      key: "type",
      header: "Rx / OTC",
      cell: (row) => (
        <Badge variant={row.requiresPrescription ? "warning" : "default"}>
          {row.requiresPrescription ? "Rx" : "OTC"}
        </Badge>
      ),
    },
    {
      key: "basePrice",
      header: "Ref Price",
      cell: (row) => <CurrencyDisplay amount={row.basePrice} />,
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => (
        <Button
          size="sm"
          onClick={() => {
            setSelectedMed(row);
            setSellingPrice(row.basePrice);
            setCostPrice(Math.round(row.basePrice * 0.75));
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add to Inventory
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Master Medicine Catalog Browser
        </h2>
        <p className="text-sm text-slate-500">
          Select verified medicines from the national catalog to stock in your pharmacy with batch &amp; price details.
        </p>
      </div>

      <DataTable
        data={medicines}
        columns={columns}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        searchPlaceholder="Search medicines to stock..."
      />

      <Dialog
        open={Boolean(selectedMed)}
        onOpenChange={(open) => !open && setSelectedMed(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stock {selectedMed?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <FormField label="Selling Price (EGP)" required>
              <Input
                type="number"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Cost Price (EGP)" required>
              <Input
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Initial Quantity" required>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </FormField>
            <FormField label="Batch Number" required>
              <Input
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
              />
            </FormField>
            <FormField label="Expiry Date" className="sm:col-span-2" required>
              <Input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedMed(null)}>
              Cancel
            </Button>
            <Button
              disabled={addMutation.isPending}
              onClick={() => addMutation.mutate()}
            >
              Confirm Stock Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
