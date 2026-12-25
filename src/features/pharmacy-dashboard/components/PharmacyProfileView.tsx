"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { pharmaciesApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import type { WorkingHour } from "@/types";
import { FormField } from "@/components/shared/FormField";
import { ImageUploader } from "@/components/shared/ImageUploader";
import { FileUploader, type UploadedFileMeta } from "@/components/shared/FileUploader";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export function PharmacyProfileView() {
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");
  const queryClient = useQueryClient();

  const { data: pharmacy, isLoading } = useQuery({
    queryKey: ["pharmacy", pharmacyId],
    queryFn: () => pharmaciesApi.getPharmacyBySlug(pharmacyId),
    enabled: Boolean(pharmacyId),
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [deliveryFee, setDeliveryFee] = useState(25);
  const [codEnabled, setCodEnabled] = useState(true);
  const [isOpen, setIsOpen] = useState(true);
  const [logoUrl, setLogoUrl] = useState("");
  const [licenseFile, setLicenseFile] = useState<UploadedFileMeta | null>(null);
  const [hours, setHours] = useState<WorkingHour[]>([]);
  const [initialized, setInitialized] = useState(false);

  if (pharmacy && !initialized) {
    setName(pharmacy.name);
    setPhone(pharmacy.phone);
    setAddress(pharmacy.address);
    setDescription(pharmacy.description);
    setDeliveryFee(pharmacy.deliveryFee);
    setCodEnabled(pharmacy.codEnabled);
    setIsOpen(pharmacy.isOpen);
    setLogoUrl(pharmacy.logoUrl ?? "");
    setHours(pharmacy.workingHours);
    setInitialized(true);
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      pharmaciesApi.updatePharmacyProfile(pharmacyId, {
        name,
        phone,
        address,
        description,
        deliveryFee: Number(deliveryFee),
        codEnabled,
        isOpen,
        logoUrl,
        workingHours: hours,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pharmacy"] });
      toast.success("Pharmacy profile & working hours updated.");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update pharmacy profile.");
    },
  });

  if (isLoading || !pharmacy) {
    return <LoadingSkeleton variant="table" count={5} />;
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Pharmacy Profile &amp; Working Hours
        </h2>
        <p className="text-sm text-slate-500">
          License #{pharmacy.licenseNumber} • Configure storefront visibility and weekly hours.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate();
        }}
        className="space-y-6"
      >
        <div className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 md:grid-cols-2">
          <ImageUploader
            label="Pharmacy Logo"
            value={logoUrl}
            onChange={setLogoUrl}
          />
          <FileUploader
            label="Update MOH License Copy"
            value={licenseFile}
            onChange={setLicenseFile}
          />

          <FormField label="Pharmacy Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Phone" required>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </FormField>
          <FormField label="Street Address" className="md:col-span-2" required>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} />
          </FormField>
          <FormField label="Storefront Bio" className="md:col-span-2">
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <FormField label="Delivery Fee (EGP)">
            <Input
              type="number"
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(Number(e.target.value))}
            />
          </FormField>

          <div className="flex flex-col justify-end gap-3">
            <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-sm font-semibold">
              <span>Accepting Orders (Open)</span>
              <Switch checked={isOpen} onCheckedChange={setIsOpen} />
            </label>
            <label className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-2.5 text-sm font-semibold">
              <span>Cash on Delivery Enabled</span>
              <Switch checked={codEnabled} onCheckedChange={setCodEnabled} />
            </label>
          </div>
        </div>

        {/* Working Hours Matrix */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Weekly Working Hours</h3>
          <div className="space-y-3">
            {hours.map((row, idx) => (
              <div
                key={row.day}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3"
              >
                <span className="w-28 text-sm font-bold capitalize text-slate-900">
                  {row.day}
                </span>
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    value={row.open}
                    disabled={row.isClosed}
                    onChange={(e) =>
                      setHours((prev) =>
                        prev.map((h, i) =>
                          i === idx ? { ...h, open: e.target.value } : h
                        )
                      )
                    }
                    className="h-9 w-32"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <Input
                    type="time"
                    value={row.close}
                    disabled={row.isClosed}
                    onChange={(e) =>
                      setHours((prev) =>
                        prev.map((h, i) =>
                          i === idx ? { ...h, close: e.target.value } : h
                        )
                      )
                    }
                    className="h-9 w-32"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <Switch
                    checked={!row.isClosed}
                    onCheckedChange={(open) =>
                      setHours((prev) =>
                        prev.map((h, i) =>
                          i === idx ? { ...h, isClosed: !open } : h
                        )
                      )
                    }
                  />
                  <span>{row.isClosed ? "Closed" : "Open"}</span>
                </label>
              </div>
            ))}
          </div>
        </div>

        <Button type="submit" size="lg" disabled={saveMutation.isPending}>
          {saveMutation.isPending ? "Saving..." : "Save Profile & Hours"}
        </Button>
      </form>
    </div>
  );
}
