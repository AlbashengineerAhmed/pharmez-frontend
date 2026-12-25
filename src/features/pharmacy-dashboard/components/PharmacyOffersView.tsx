"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { offersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { FormField } from "@/components/shared/FormField";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function PharmacyOffersView() {
  const t = useTranslations("pharmacyPortal.offers");
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [discountPercent, setDiscountPercent] = useState(15);

  const { data: offers = [] } = useQuery({
    queryKey: ["offers", pharmacyId],
    queryFn: () => offersApi.listOffers(pharmacyId),
    enabled: Boolean(pharmacyId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      offersApi.createOffer({
        pharmacyId,
        pharmacyName: isMockApiMode() ? "Maadi Green Care Pharmacy" : "",
        title,
        titleAr: title,
        subtitle,
        subtitleAr: subtitle,
        badgeText: `${discountPercent}% OFF`,
        discountPercent: Number(discountPercent),
        validUntil: new Date(Date.now() + 30 * 86400000).toISOString(),
        isActive: true,
        tone: "emerald",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers"] });
      setOpen(false);
      setTitle("");
      setSubtitle("");
      toast.success(t("offerPublishedToast"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("offerCreateErrorToast"));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => offersApi.toggleOffer(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["offers"] }),
    onError: (err: Error) => toast.error(err.message || t("offerToggleErrorToast")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => offersApi.deleteOffer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers"] });
      toast.success(t("offerDeletedToast"));
    },
    onError: (err: Error) => toast.error(err.message || t("offerDeleteErrorToast")),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t("title")}</h2>
          <p className="text-sm text-slate-500">{t("subtitle")}</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" />
              {t("createOffer")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("newPromoDialogTitle")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <FormField label={t("offerTitleLabel")} required>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("offerTitlePlaceholder")}
                />
              </FormField>
              <FormField label={t("descriptionLabel")} required>
                <Input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder={t("descriptionPlaceholder")}
                />
              </FormField>
              <FormField label={t("discountPercentLabel")} required>
                <Input
                  type="number"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                />
              </FormField>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                {t("cancelBtn")}
              </Button>
              <Button
                disabled={!title.trim() || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                {t("publishOffer")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant="lemon">{offer.badgeText}</Badge>
                <Switch
                  checked={offer.isActive}
                  onCheckedChange={() => toggleMutation.mutate(offer.id)}
                />
              </div>
              <h3 className="text-lg font-bold text-slate-900">{offer.title}</h3>
              <p className="text-sm text-slate-500">{offer.subtitle}</p>
            </div>
            <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => deleteMutation.mutate(offer.id)}
              >
                <Trash2 className="h-4 w-4 text-rose-600" />
                {t("deleteOffer")}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
