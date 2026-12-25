"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  MapPin,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminApi,
  cartApi,
  ordersApi,
  pharmaciesApi,
  prescriptionsApi,
  usersApi,
} from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { useAppLocale } from "@/providers/LocaleContext";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { EmptyState } from "@/components/shared/EmptyState";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PaymentMethod } from "@/types";
import { cn } from "@/utils/cn";

type CheckoutValues = {
  fullName: string;
  phone: string;
  governorate: string;
  city: string;
  street: string;
  building: string;
  notes?: string;
  paymentMethod: "card" | "wallet" | "cod";
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
};

export function CheckoutView() {
  const t = useTranslations("checkoutPage");
  const tStatus = useTranslations("status");
  const router = useRouter();
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const items = useCartStore((s) => s.items);
  const appliedCoupon = useCartStore((s) => s.appliedCoupon);
  const clearCart = useCartStore((s) => s.clearCart);
  const getTotals = useCartStore((s) => s.getTotals);

  const [selectedRxId, setSelectedRxId] = useState<string>("none");

  const checkoutSchema = useMemo(
    () =>
      z.object({
        fullName: z.string().min(2, t("errRecipientName")),
        phone: z.string().min(8, t("errPhone")),
        governorate: z.string().min(2, t("errGovernorate")),
        city: z.string().min(2, t("errCity")),
        street: z.string().min(3, t("errStreet")),
        building: z.string().min(1, t("errBuilding")),
        notes: z.string().optional(),
        paymentMethod: z.enum(["card", "wallet", "cod"]),
        cardNumber: z.string().optional(),
        cardExpiry: z.string().optional(),
        cardCvv: z.string().optional(),
      }),
    [t]
  );

  const activePharmacyId = items[0]?.pharmacyId;

  const { data: pharmacy } = useQuery({
    queryKey: ["pharmacy", activePharmacyId],
    queryFn: () => pharmaciesApi.getPharmacyBySlug(activePharmacyId!),
    enabled: Boolean(activePharmacyId),
  });

  const { data: platformSettings } = useQuery({
    queryKey: ["platform-settings", "public"],
    queryFn: () => adminApi.getPublicSettings(),
  });

  const { data: savedAddresses = [] } = useQuery({
    queryKey: ["addresses", user?.id],
    queryFn: () => usersApi.listAddresses(user?.id ?? "usr-customer-1"),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const { data: prescriptions = [] } = useQuery({
    queryKey: ["prescriptions", user?.id],
    queryFn: () =>
      prescriptionsApi.listPrescriptions({
        customerId: user?.id ?? "usr-customer-1",
      }),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const defaultAddr = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    values: {
      fullName: user?.name ?? t("defaultRecipientName"),
      phone: user?.phone ?? "+20 100 245 8891",
      governorate: defaultAddr?.governorate ?? t("defaultGovernorate"),
      city: defaultAddr?.city ?? t("defaultCity"),
      street: defaultAddr?.street ?? t("defaultStreet"),
      building: defaultAddr?.building ?? "24",
      notes: defaultAddr?.notes ?? "",
      paymentMethod: "card",
      cardNumber: "",
      cardExpiry: "",
      cardCvv: "",
    },
  });

  const paymentMethod = watch("paymentMethod");
  const codAllowed =
    (pharmacy?.codEnabled ?? true) &&
    (platformSettings?.codGlobalEnabled ?? true);

  const totals = getTotals();

  const createOrderMutation = useMutation({
    mutationFn: async (values: CheckoutValues) => {
      if (!user && !isMockApiMode()) {
        router.push("/login");
        throw { message: t("signInRequired") };
      }
      if (values.paymentMethod === "card") {
        if (!values.cardNumber || values.cardNumber.replace(/\s+/g, "").length < 12) {
          throw { message: t("invalidCardNumber") };
        }
      }
      if (totals.requiresPrescription && selectedRxId === "none") {
        throw {
          message: t("rxSelectionRequired"),
        };
      }
      if (!isMockApiMode() && items.length > 0) {
        await cartApi.syncCart(items);
      }

      const order = await ordersApi.createOrder({
        customerId: user?.id ?? "usr-customer-1",
        customerName: values.fullName,
        customerPhone: values.phone,
        pharmacyId: activePharmacyId!,
        items: items.map((i) => ({
          medicineId: i.medicineId,
          medicineName: i.medicineName,
          medicineNameAr: i.medicineNameAr,
          packSize: i.packSize,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          totalPrice: i.unitPrice * i.quantity,
        })),
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        discountAmount: totals.discountAmount,
        couponCode: appliedCoupon?.code,
        totalAmount: totals.totalAmount,
        paymentMethod: values.paymentMethod as PaymentMethod,
        prescriptionId: selectedRxId === "none" ? undefined : selectedRxId,
        deliveryAddress: {
          label: t("deliveryAddressLabel", { city: values.city }),
          governorate: values.governorate,
          city: values.city,
          street: values.street,
          building: values.building,
          notes: values.notes,
        },
      });
      await cartApi.clearCart();
      clearCart();
      return order;
    },
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success(t("orderConfirmedToast", { orderNumber: order.orderNumber }));
      router.push(`/orders/${order.id}?confirmed=true`);
    },
    onError: (err: unknown) => {
      const msg = (err as { message?: string })?.message ?? t("checkoutFailed");
      toast.error(msg);
    },
  });

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyDesc")}
          action={
            <Button asChild>
              <Link href="/medicines">{t("browseMedicines")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="br-30 bg-gradient-to-br from-[#13294e] via-[#1f4482] to-[#2d5ea8] px-8 py-10 text-white shadow-lg">
        <h1 className="text-3xl font-bold text-white sm:text-4xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-[#efece4]">
          {t("fulfillingFrom")}{" "}
          <span className="font-bold text-[#ffb000]">
            {locale === "ar" ? items[0].pharmacyNameAr : items[0].pharmacyName}
          </span>
        </p>
      </div>

      <form
        onSubmit={handleSubmit((vals) => createOrderMutation.mutate(vals))}
        className="grid gap-8 lg:grid-cols-12"
        noValidate
      >
        <div className="space-y-6 lg:col-span-8">
          {/* Saved Address Quick Selector */}
          {savedAddresses.length > 0 && (
            <div className="rounded-3xl border border-[#e2ddd0] bg-white p-6">
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                <MapPin className="h-4 w-4 text-[#2d5ea8]" />
                {t("savedAddresses")}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => {
                      setValue("governorate", addr.governorate);
                      setValue("city", addr.city);
                      setValue("street", addr.street);
                      setValue("building", addr.building);
                      setValue("notes", addr.notes ?? "");
                    }}
                    className="rounded-2xl border border-[#e2ddd0] p-3.5 text-start transition-colors hover:border-[#2d5ea8] hover:bg-[#eaf0fa]/60 cursor-pointer"
                  >
                    <p className="text-sm font-bold text-slate-900">{addr.label}</p>
                    <p className="text-xs text-slate-500">
                      {addr.building} {addr.street}, {addr.city}, {addr.governorate}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Delivery Details */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{t("deliveryDetails")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={t("recipientName")} required error={errors.fullName?.message}>
                <Input {...register("fullName")} />
              </FormField>
              <FormField label={t("mobilePhone")} required error={errors.phone?.message}>
                <Input {...register("phone")} />
              </FormField>
              <FormField label={t("governorate")} required error={errors.governorate?.message}>
                <Input {...register("governorate")} />
              </FormField>
              <FormField label={t("cityDistrict")} required error={errors.city?.message}>
                <Input {...register("city")} />
              </FormField>
              <FormField label={t("street")} required error={errors.street?.message}>
                <Input {...register("street")} />
              </FormField>
              <FormField label={t("buildingApt")} required error={errors.building?.message}>
                <Input {...register("building")} />
              </FormField>
            </div>
            <FormField label={t("courierNotes")}>
              <Input {...register("notes")} placeholder={t("courierNotesPlaceholder")} />
            </FormField>
          </div>

          {/* Rx Attachment if needed */}
          {totals.requiresPrescription && (
            <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 space-y-3">
              <h2 className="text-base font-bold text-amber-900">
                {t("rxRequiredTitle")}
              </h2>
              <p className="text-xs text-amber-800">
                {t.rich("rxRequiredDesc", {
                  link: (chunks) => (
                    <Link href="/prescriptions" className="font-bold underline">
                      {chunks}
                    </Link>
                  ),
                })}
              </p>
              <Select value={selectedRxId} onValueChange={setSelectedRxId}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder={t("chooseRxPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("selectRxNone")}</SelectItem>
                  {prescriptions.map((rx) => (
                    <SelectItem key={rx.id} value={rx.id}>
                      {rx.referenceCode} — {rx.fileName} ({tStatus(rx.status)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Payment Method */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">{t("paymentMethod")}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: "card",
                  label: t("methodCard"),
                  icon: CreditCard,
                  enabled: true,
                },
                {
                  id: "wallet",
                  label: t("methodWallet"),
                  icon: Smartphone,
                  enabled: true,
                },
                {
                  id: "cod",
                  label: t("methodCod"),
                  icon: Banknote,
                  enabled: codAllowed,
                },
              ].map((option) => {
                const Icon = option.icon;
                const active = paymentMethod === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={!option.enabled}
                    onClick={() =>
                      setValue("paymentMethod", option.id as CheckoutValues["paymentMethod"])
                    }
                    className={cn(
                      "flex flex-col items-start gap-2 rounded-2xl border p-4 text-start transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                      active
                        ? "border-[#2d5ea8] bg-[#eaf0fa] text-[#13294e]"
                        : "border-[#e2ddd0] hover:border-[#2d5ea8]/45"
                    )}
                  >
                    <Icon className="h-5 w-5 text-[#2d5ea8]" />
                    <span className="text-sm font-bold">{option.label}</span>
                    {!option.enabled && (
                      <span className="text-[11px] text-rose-600">
                        {t("codDisabled")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {paymentMethod === "card" && (
              <div className="grid gap-4 rounded-2xl bg-[#efece4] p-4 sm:grid-cols-3">
                <FormField label={t("cardNumber")} className="sm:col-span-3">
                  <Input
                    {...register("cardNumber")}
                    placeholder="4242 •••• •••• 4242"
                  />
                </FormField>
                <FormField label={t("cardExpiry")}>
                  <Input {...register("cardExpiry")} placeholder="08/28" />
                </FormField>
                <FormField label={t("cardCvv")}>
                  <Input {...register("cardCvv")} placeholder="123" />
                </FormField>
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="sticky top-28 space-y-5 rounded-3xl border border-[#d8d2c3] bg-[#efece4] p-6">
            <h2 className="text-lg font-bold text-slate-900">{t("orderItems")}</h2>
            <div className="space-y-3 border-b border-[#d8d2c3] pb-4">
              {items.map((i) => (
                <div key={i.id} className="flex justify-between text-sm">
                  <span className="text-slate-700">
                    {i.quantity}× {locale === "ar" ? i.medicineNameAr : i.medicineName}
                  </span>
                  <CurrencyDisplay
                    amount={i.unitPrice * i.quantity}
                    className="font-semibold text-slate-900"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-700">
                <span>{t("subtotal")}</span>
                <CurrencyDisplay amount={totals.subtotal} />
              </div>
              <div className="flex justify-between text-slate-700">
                <span>{t("delivery")}</span>
                <CurrencyDisplay amount={totals.deliveryFee} />
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between font-semibold text-[#2d5ea8]">
                  <span>{t("discount")}</span>
                  <span>
                    -<CurrencyDisplay amount={totals.discountAmount} />
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#d8d2c3] pt-3 text-base font-bold text-slate-900">
                <span>{t("totalDue")}</span>
                <CurrencyDisplay amount={totals.totalAmount} className="text-[#2d5ea8]" />
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || createOrderMutation.isPending}
              className="w-full"
            >
              <CheckCircle2 className="h-4 w-4" />
              {createOrderMutation.isPending ? t("placingOrder") : t("placeOrderNow")}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
