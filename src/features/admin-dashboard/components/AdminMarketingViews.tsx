"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { couponsApi, offersApi } from "@/services/api";
import type { Coupon } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { FormField } from "@/components/shared/FormField";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { formatDate } from "@/utils/date";

export function AdminCouponsView() {
  const t = useTranslations("adminPortal.marketing");
  const tCommon = useTranslations("common");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] =
    useState<Coupon["discountType"]>("percentage");
  const [discountValue, setDiscountValue] = useState(15);
  const [minOrderAmount, setMinOrderAmount] = useState(200);

  const { data: coupons = [], isLoading } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: () => couponsApi.listCoupons(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      couponsApi.createCoupon({
        code,
        description,
        descriptionAr: description,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount),
        usageLimit: 500,
        expiresAt: new Date(Date.now() + 60 * 86400000).toISOString(),
        isActive: true,
      }),
    onSuccess: (c) => {
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      setOpen(false);
      setCode("");
      toast.success(t("couponCreated", { code: c.code }));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => couponsApi.toggleCoupon(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-coupons"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => couponsApi.deleteCoupon(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      toast.success(t("couponRemoved"));
    },
  });

  const columns: DataTableColumn<Coupon>[] = [
    { key: "code", header: t("colCode"), cell: (c) => <span className="font-bold">{c.code}</span> },
    {
      key: "desc",
      header: t("colDescription"),
      cell: (c) => (locale === "ar" ? c.descriptionAr : c.description),
    },
    {
      key: "val",
      header: t("colDiscount"),
      cell: (c) =>
        c.discountType === "percentage"
          ? `${c.discountValue}%`
          : c.discountType === "free_delivery"
            ? t("freeShipping")
            : <CurrencyDisplay amount={c.discountValue} />,
    },
    { key: "used", header: t("colUsage"), cell: (c) => `${c.usedCount}/${c.usageLimit}` },
    { key: "exp", header: t("colExpires"), cell: (c) => formatDate(c.expiresAt, locale) },
    {
      key: "active",
      header: t("colActive"),
      cell: (c) => (
        <Switch
          checked={c.isActive}
          onCheckedChange={() => toggleMutation.mutate(c.id)}
        />
      ),
    },
    {
      key: "del",
      header: tCommon("delete"),
      cell: (c) => (
        <Button
          size="icon"
          variant="ghost"
          aria-label={tCommon("delete")}
          onClick={() => deleteMutation.mutate(c.id)}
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
          <h2 className="text-2xl font-bold text-slate-900">{t("couponsTitle")}</h2>
          <p className="text-sm text-slate-500">{t("couponsSubtitle")}</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" />{t("createCoupon")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{t("newPromoCoupon")}</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2">
              <FormField label={t("couponCodeLabel")} required>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t("couponCodePlaceholder")}
                />
              </FormField>
              <FormField label={t("descriptionLabel")} required>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </FormField>
              <FormField label={t("typeLabel")}>
                <Select
                  value={discountType}
                  onValueChange={(v) => setDiscountType(v as Coupon["discountType"])}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">{t("discountPercentage")}</SelectItem>
                    <SelectItem value="fixed">{t("discountFixed")}</SelectItem>
                    <SelectItem value="free_delivery">{t("discountFreeDelivery")}</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label={t("valueLabel")}>
                  <Input
                    type="number"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                  />
                </FormField>
                <FormField label={t("minOrderLabel")}>
                  <Input
                    type="number"
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                  />
                </FormField>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>{tCommon("cancel")}</Button>
              <Button disabled={!code.trim()} onClick={() => createMutation.mutate()}>
                {t("saveCoupon")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        data={coupons}
        columns={columns}
        rowKey={(c) => c.id}
        isLoading={isLoading}
        exportFilename="pharmez-coupons"
      />
    </div>
  );
}

export function AdminOffersBannersView() {
  const t = useTranslations("adminPortal.marketing");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [offerTitle, setOfferTitle] = useState("");
  const [offerDiscount, setOfferDiscount] = useState(20);

  const { data: offers = [] } = useQuery({
    queryKey: ["offers"],
    queryFn: () => offersApi.listOffers(),
  });

  const { data: banners = [] } = useQuery({
    queryKey: ["banners"],
    queryFn: () => offersApi.listBanners(),
  });

  const createOffer = useMutation({
    mutationFn: () =>
      offersApi.createOffer({
        title: offerTitle,
        titleAr: offerTitle,
        subtitle: "Platform-wide promotion",
        subtitleAr: "عرض شامل على المنصة",
        badgeText: t("offerBadge", { discount: offerDiscount }),
        discountPercent: offerDiscount,
        validUntil: new Date(Date.now() + 30 * 86400000).toISOString(),
        isActive: true,
        tone: "emerald",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offers"] });
      setOfferTitle("");
      toast.success(t("offerCreated"));
    },
  });

  const saveBanner = useMutation({
    mutationFn: () =>
      offersApi.saveBanner({
        title: bannerTitle,
        titleAr: bannerTitle,
        subtitle: bannerSubtitle || "Featured healthcare campaign",
        subtitleAr: bannerSubtitle || "حملة صحية مميزة",
        ctaLabel: "Explore Now",
        ctaLabelAr: "تصفح الآن",
        ctaHref: "/medicines",
        position: "promo",
        isActive: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["banners"] });
      setBannerTitle("");
      setBannerSubtitle("");
      toast.success(t("bannerAdded"));
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("offersBannersTitle")}</h2>
        <p className="text-sm text-slate-500">{t("offersBannersSubtitle")}</p>
      </div>

      <Tabs defaultValue="offers">
        <TabsList>
          <TabsTrigger value="offers">{t("offersTab", { count: offers.length })}</TabsTrigger>
          <TabsTrigger value="banners">{t("bannersTab", { count: banners.length })}</TabsTrigger>
        </TabsList>

        <TabsContent value="offers" className="space-y-4 pt-4">
          <div className="flex flex-wrap gap-3 rounded-3xl border border-slate-200 bg-white p-4">
            <Input
              value={offerTitle}
              onChange={(e) => setOfferTitle(e.target.value)}
              placeholder={t("offerTitlePlaceholder")}
              className="flex-1"
            />
            <Input
              type="number"
              value={offerDiscount}
              onChange={(e) => setOfferDiscount(Number(e.target.value))}
              className="w-28"
            />
            <Button
              disabled={!offerTitle.trim()}
              onClick={() => createOffer.mutate()}
            >
              {t("addOffer")}
            </Button>
          </div>

          <DataTable
            data={offers}
            rowKey={(o) => o.id}
            columns={[
              {
                key: "title",
                header: t("colOffer"),
                cell: (o) => (locale === "ar" ? o.titleAr : o.title),
              },
              { key: "badge", header: t("colBadge"), cell: (o) => o.badgeText },
              {
                key: "active",
                header: t("colActive"),
                cell: (o) => (
                  <Switch
                    checked={o.isActive}
                    onCheckedChange={() =>
                      offersApi
                        .toggleOffer(o.id)
                        .then(() => queryClient.invalidateQueries({ queryKey: ["offers"] }))
                    }
                  />
                ),
              },
            ]}
          />
        </TabsContent>

        <TabsContent value="banners" className="space-y-4 pt-4">
          <div className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
            <Input
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              placeholder={t("bannerTitlePlaceholder")}
            />
            <Input
              value={bannerSubtitle}
              onChange={(e) => setBannerSubtitle(e.target.value)}
              placeholder={t("bannerSubtitlePlaceholder")}
            />
            <Button
              disabled={!bannerTitle.trim()}
              onClick={() => saveBanner.mutate()}
            >
              {t("publishBanner")}
            </Button>
          </div>

          <DataTable
            data={banners}
            rowKey={(b) => b.id}
            columns={[
              {
                key: "title",
                header: t("colHeadline"),
                cell: (b) => (locale === "ar" ? b.titleAr : b.title),
              },
              {
                key: "sub",
                header: t("colSubtitle"),
                cell: (b) => (locale === "ar" ? b.subtitleAr : b.subtitle),
              },
              {
                key: "pos",
                header: t("colSlot"),
                cell: (b) => (b.position === "hero" ? t("slotHero") : t("slotPromo")),
              },
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
