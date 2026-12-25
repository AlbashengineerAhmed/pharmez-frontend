"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, MapPin, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { usersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { FormField } from "@/components/shared/FormField";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const addressSchema = z.object({
  label: z.string().min(2, "Address label is required (e.g. Home)."),
  governorate: z.string().min(2, "Governorate is required."),
  city: z.string().min(2, "City is required."),
  street: z.string().min(3, "Street is required."),
  building: z.string().min(1, "Building number is required."),
  phone: z.string().min(8, "Phone number is required."),
  notes: z.string().optional(),
});

type AddressValues = z.infer<typeof addressSchema>;

export function AddressesView() {
  const t = useTranslations("account");
  const user = useAuthStore((s) => s.user);
  const userId = user?.id ?? (isMockApiMode() ? "usr-customer-1" : "");
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: addresses = [] } = useQuery({
    queryKey: ["addresses", userId],
    queryFn: () => usersApi.listAddresses(userId),
    enabled: Boolean(userId),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: "",
      governorate: "Cairo",
      city: "Maadi",
      street: "",
      building: "",
      phone: user?.phone ?? "+20 100 245 8891",
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: AddressValues) => {
      if (!userId) throw new Error("Please sign in to save addresses.");
      return usersApi.createAddress(userId, {
        ...values,
        isDefault: addresses.length === 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses", userId] });
      reset();
      toast.success(t("addressAdded"));
    },
    onError: (err: Error) => toast.error(err.message || "Failed to add address"),
  });

  const setDefaultMutation = useMutation({
    mutationFn: (addressId: string) => usersApi.setDefaultAddress(userId, addressId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses", userId] });
      toast.success(t("defaultUpdated"));
    },
    onError: (err: Error) => toast.error(err.message || "Failed to update default address"),
  });

  const deleteMutation = useMutation({
    mutationFn: (addressId: string) => usersApi.deleteAddress(userId, addressId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["addresses", userId] });
      setDeleteId(null);
      toast.success(t("addressDeleted"));
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete address"),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("addressesTitle")}
        subtitle={t("addressesSubtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("profileBreadcrumb"), href: "/profile" },
          { label: t("addressesBreadcrumb") },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#2d5ea8]" />
                  <h3 className="font-bold text-slate-900">{addr.label}</h3>
                  {addr.isDefault && <Badge>{t("defaultBadge")}</Badge>}
                </div>
                <p className="text-sm text-slate-600">
                  {t("bldgPrefix")} {addr.building}, {addr.street}, {addr.city}, {addr.governorate}
                </p>
                <p className="text-xs text-slate-500">{addr.phone}</p>
              </div>
              <div className="flex items-center gap-2">
                {!addr.isDefault && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDefaultMutation.mutate(addr.id)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t("setDefault")}
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setDeleteId(addr.id)}
                  aria-label={t("deleteAddressAria")}
                >
                  <Trash2 className="h-4 w-4 text-rose-600" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Plus className="h-5 w-5 text-[#2d5ea8]" />
            {t("addAddressTitle")}
          </h2>
          <FormField label={t("labelField")} required error={errors.label?.message}>
            <Input {...register("label")} placeholder={t("labelPlaceholder")} />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t("governorateField")} required error={errors.governorate?.message}>
              <Input {...register("governorate")} />
            </FormField>
            <FormField label={t("cityField")} required error={errors.city?.message}>
              <Input {...register("city")} />
            </FormField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t("streetField")} required error={errors.street?.message}>
              <Input {...register("street")} placeholder={t("streetPlaceholder")} />
            </FormField>
            <FormField label={t("buildingField")} required error={errors.building?.message}>
              <Input {...register("building")} />
            </FormField>
          </div>
          <FormField label={t("phoneNumber")} required error={errors.phone?.message}>
            <Input {...register("phone")} />
          </FormField>
          <FormField label={t("notesField")}>
            <Input {...register("notes")} placeholder={t("notesPlaceholder")} />
          </FormField>
          <Button type="submit" disabled={createMutation.isPending} className="w-full">
            {t("saveAddressBtn")}
          </Button>
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={t("deleteAddressTitle")}
        description={t("deleteAddressDesc")}
        destructive
        onConfirm={() => {
          if (deleteId) deleteMutation.mutate(deleteId);
        }}
      />
    </div>
  );
}
