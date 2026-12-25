"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  Store,
  Ticket,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/stores/cart.store";
import { cartApi, couponsApi } from "@/services/api";
import { useAppLocale } from "@/providers/LocaleContext";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { ProductArtwork } from "@/components/shared/ProductArtwork";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function CartView() {
  const t = useTranslations("cart");
  const tCommon = useTranslations("common");
  const tNav = useTranslations("nav");
  const tShared = useTranslations("shared");
  const { locale } = useAppLocale();
  const items = useCartStore((s) => s.items);
  const appliedCoupon = useCartStore((s) => s.appliedCoupon);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const applyCoupon = useCartStore((s) => s.applyCoupon);
  const getTotals = useCartStore((s) => s.getTotals);

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code ?? "");
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const totals = getTotals();

  const handleQty = async (id: string, nextQty: number) => {
    updateQuantity(id, nextQty);
    await cartApi.syncCart(useCartStore.getState().items);
  };

  const handleRemove = async (id: string) => {
    removeItem(id);
    await cartApi.syncCart(useCartStore.getState().items);
    toast.success(t("itemRemovedToast"));
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setValidatingCoupon(true);
    try {
      const pharmacyId = items[0]?.pharmacyId;
      const coupon = await couponsApi.validateCoupon(
        couponInput,
        totals.subtotal,
        pharmacyId
      );
      applyCoupon(coupon);
      await cartApi.setCoupon(coupon.code);
      toast.success(t("couponAppliedToast", { code: coupon.code }));
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? t("invalidCouponToast");
      toast.error(msg);
    } finally {
      setValidatingCoupon(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1640px] space-y-8 px-4 py-4 sm:px-6 lg:px-10">
        <PharmezSubBanner
          title={t("title")}
          subtitle={t("bannerSubtitle")}
          breadcrumbs={[{ label: tNav("home"), href: "/home" }, { label: tNav("cart") }]}
        />
        <div className="mx-auto max-w-4xl py-8">
          <EmptyState
            title={t("emptyTitle")}
            description={t("emptyDesc")}
            action={
              <Button asChild size="lg">
                <Link href="/medicines">{t("continueShopping")}</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const activePharmacy = items[0];

  return (
    <div className="mx-auto max-w-[1640px] space-y-8 px-4 py-4 sm:px-6 lg:px-10">
      <PharmezSubBanner
        title={t("title")}
        subtitle={t("bannerSubtitle")}
        breadcrumbs={[{ label: tNav("home"), href: "/home" }, { label: tNav("cart") }]}
      />

      <div className="mx-auto max-w-7xl space-y-6 py-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#d8d2c3] bg-[#efece4] px-5 py-2 text-xs font-bold text-slate-900">
          <Store className="h-4 w-4 text-[#2d5ea8]" />
          <span>
            {t("pharmacyLockNotice")}{" "}
            {locale === "ar"
              ? activePharmacy.pharmacyNameAr
              : activePharmacy.pharmacyName}
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#efece4] pb-5 font-bold text-slate-900">
                <span>{t("title")}</span>
                <span>({t("itemsCount", { count: totals.itemsCount })})</span>
              </div>

              <div className="divide-y divide-[#efece4]">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-6"
                  >
                    <div className="flex items-center gap-4 min-w-[240px] flex-1">
                      <div className="flex h-[93px] w-[93px] shrink-0 items-center justify-center rounded-[15px] bg-[#efece4]">
                        <ProductArtwork
                          dosageForm="Capsule"
                          tone="transparent"
                          className="h-20 w-20 p-1"
                        />
                      </div>
                      <div className="space-y-1">
                        <Link
                          href={`/medicines/${item.medicineSlug}`}
                          className="text-lg font-bold text-slate-900 hover:text-[#2d5ea8]"
                        >
                          {locale === "ar" ? item.medicineNameAr : item.medicineName}
                        </Link>
                        <p className="text-xs text-slate-500">{t("packPrefix")} {item.packSize}</p>
                        {item.requiresPrescription && (
                          <Badge variant="warning">{tCommon("rxRequired")}</Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-5">
                      <div className="inline-flex h-10 items-center rounded-[18.5px] border border-[#d8d2c3] px-2">
                        <button
                          type="button"
                          onClick={() => handleQty(item.id, item.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#efece4] cursor-pointer"
                          aria-label={t("decreaseQtyAria")}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQty(item.id, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#efece4] cursor-pointer"
                          aria-label={t("increaseQtyAria")}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="w-24 text-end">
                        <CurrencyDisplay
                          amount={item.unitPrice * item.quantity}
                          className="text-lg font-bold text-[#2d5ea8]"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        className="rounded-full p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        aria-label={t("removeItemAria")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Link
              href="/medicines"
              className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 hover:text-[#2d5ea8]"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              {t("continueShopping")}
            </Link>
          </div>

          <div className="lg:col-span-4">
            <div className="sticky top-28 space-y-5 rounded-[24px] border border-[#d8d2c3] bg-[#efece4] p-6">
              <h2 className="text-xl font-bold text-slate-900">{t("orderSummary")}</h2>

              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Ticket className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]" />
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder={t("couponPlaceholder")}
                      className="rounded-full ps-9 bg-white"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={validatingCoupon}>
                    {t("applyCoupon")}
                  </Button>
                </div>
                {appliedCoupon && (
                  <div className="flex items-center justify-between rounded-xl bg-[#2d5ea8]/12 px-3 py-1.5 text-xs font-semibold text-[#2d5ea8]">
                    <span>{t("couponActive", { code: appliedCoupon.code })}</span>
                    <button
                      type="button"
                      onClick={() => {
                        applyCoupon(null);
                        setCouponInput("");
                      }}
                      className="underline cursor-pointer"
                    >
                      {tShared("remove")}
                    </button>
                  </div>
                )}
                <p className="text-[11px] text-slate-600">
                  {t("tryCouponsPrefix")} <span className="font-bold">WELCOME10</span>,{" "}
                  <span className="font-bold">PHARMA50</span>,{" "}
                  <span className="font-bold">FREEDEL</span>
                </p>
              </form>

              <div className="space-y-2.5 border-t border-[#d8d2c3] pt-4 text-sm">
                <div className="flex justify-between text-slate-700">
                  <span>{t("subtotal")}</span>
                  <CurrencyDisplay amount={totals.subtotal} className="font-semibold text-slate-900" />
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>{t("deliveryFee")}</span>
                  <CurrencyDisplay amount={totals.deliveryFee} className="font-semibold text-slate-900" />
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-[#2d5ea8] font-semibold">
                    <span>{t("discount")}</span>
                    <span>
                      -<CurrencyDisplay amount={totals.discountAmount} />
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#d8d2c3] pt-3 text-lg font-bold text-slate-900">
                  <span>{t("total")}</span>
                  <CurrencyDisplay amount={totals.totalAmount} className="text-[#2d5ea8]" />
                </div>
              </div>

              <Link href="/checkout" className="primary_btn w-full">
                {t("checkoutBtn")}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#2d5ea8]" />
                <span>{t("batchVerificationNote")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
