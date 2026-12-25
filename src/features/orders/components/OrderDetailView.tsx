"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  MapPin,
  Phone,
  Star,
  Store,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ordersApi, reviewsApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import { canCustomerCancelOrder } from "../domain/order-rules";
import { OrderTimeline } from "@/components/shared/OrderTimeline";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FormField } from "@/components/shared/FormField";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/utils/date";

export function OrderDetailView({ orderId }: { orderId: string }) {
  const t = useTranslations("orderDetail");
  const tCommon = useTranslations("common");
  const { locale } = useAppLocale();
  const user = useAuthStore((s) => s.user);
  const searchParams = useSearchParams();
  const isConfirmed = searchParams.get("confirmed") === "true";
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => ordersApi.getOrderById(orderId),
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      ordersApi.cancelOrder(orderId, t("cancelReason")),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setCancelOpen(false);
      toast.success(t("orderCancelledToast"));
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? t("cancelError"));
    },
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      reviewsApi.createReview({
        orderId: order!.id,
        targetType: "pharmacy",
        targetId: order!.pharmacyId,
        targetName: order!.pharmacyName,
        customerId: user?.id ?? order!.customerId,
        customerName: user?.name ?? order!.customerName,
        rating: reviewRating,
        comment: reviewComment,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      setReviewOpen(false);
      setReviewComment("");
      toast.success(t("reviewSubmittedToast"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("reviewError"));
    },
  });

  if (isLoading || !order) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingSkeleton variant="detail" />
      </div>
    );
  }

  const cancellable = canCustomerCancelOrder(order.status);
  const pharmacyDisplayName =
    locale === "ar" ? order.pharmacyNameAr : order.pharmacyName;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {isConfirmed && (
        <div className="flex items-center gap-3 rounded-3xl border border-[#2d5ea8]/30 bg-[#eaf0fa] p-5 text-[#13294e]">
          <CheckCircle2 className="h-7 w-7 shrink-0 text-[#2d5ea8]" />
          <div>
            <h2 className="text-lg font-bold">{t("confirmedTitle")}</h2>
            <p className="text-sm text-[#1c3d72]">
              {t("confirmedDesc", {
                orderNumber: order.orderNumber,
                pharmacy: pharmacyDisplayName,
              })}
            </p>
          </div>
        </div>
      )}

      <PharmezSubBanner
        title={t("bannerTitle", { orderNumber: order.orderNumber })}
        subtitle={t("bannerSubtitle", {
          date: formatDateTime(order.createdAt, locale),
        })}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("ordersBreadcrumb"), href: "/orders" },
          { label: order.orderNumber },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[30px] border border-[#d8d2c3] bg-[#efece4] px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-slate-800">{t("currentStatus")}</span>
          <StatusBadge status={order.status} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {cancellable && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setCancelOpen(true)}
            >
              <XCircle className="h-4 w-4" />
              {t("cancelOrder")}
            </Button>
          )}
          {order.status === "delivered" && (
            <Button size="sm" onClick={() => setReviewOpen(true)}>
              <Star className="h-4 w-4" />
              {t("writeVerifiedReview")}
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link href="/complaints">{t("reportProblem")}</Link>
          </Button>
        </div>
      </div>

      {/* Timeline */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          {t("timelineTitle")}
        </h2>
        <OrderTimeline
          currentStatus={order.status}
          events={order.timeline}
          locale={locale}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <h2 className="mb-4 text-lg font-bold text-slate-900">{t("itemsTitle")}</h2>
          <div className="divide-y divide-slate-100">
            {order.items.map((item) => (
              <div
                key={item.medicineId}
                className="flex items-center justify-between py-3.5"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {locale === "ar" ? item.medicineNameAr : item.medicineName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.packSize} • {t("qtyPrefix", { qty: item.quantity })} ×{" "}
                    <CurrencyDisplay amount={item.unitPrice} />
                  </p>
                </div>
                <CurrencyDisplay
                  amount={item.totalPrice}
                  className="font-bold text-slate-900"
                />
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>{t("subtotal")}</span>
              <CurrencyDisplay amount={order.subtotal} />
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{t("deliveryFee")}</span>
              <CurrencyDisplay amount={order.deliveryFee} />
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#2d5ea8]">
                <span>
                  {order.couponCode
                    ? t("discountWithCode", { code: order.couponCode })
                    : t("discount")}
                </span>
                <span>
                  -<CurrencyDisplay amount={order.discountAmount} />
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#efece4] pt-2 text-base font-bold text-slate-900">
              <span>{t("total")}</span>
              <CurrencyDisplay amount={order.totalAmount} className="text-[#2d5ea8]" />
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-3xl border border-[#e2ddd0] bg-white p-5 space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Store className="h-4 w-4 text-[#2d5ea8]" />
              {t("fulfillingPharmacy")}
            </h3>
            <p className="text-sm font-semibold text-[#2d5ea8]">
              {pharmacyDisplayName}
            </p>
            <p className="text-xs text-slate-500">{order.pharmacyAddress}</p>
            <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
              <Phone className="h-3.5 w-3.5" />
              {order.pharmacyPhone}
            </p>
          </div>

          <div className="rounded-3xl border border-[#e2ddd0] bg-white p-5 space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-[#2d5ea8]" />
              {t("deliveryAddress")}
            </h3>
            <p className="text-sm font-semibold text-slate-900">
              {order.deliveryAddress.label}
            </p>
            <p className="text-xs text-slate-500">
              {order.deliveryAddress.building} {order.deliveryAddress.street},{" "}
              {order.deliveryAddress.city}, {order.deliveryAddress.governorate}
            </p>
            {order.deliveryAgentName && (
              <p className="pt-2 text-xs text-[#2d5ea8] font-semibold">
                {t("courierInfo", {
                  name: order.deliveryAgentName,
                  phone: order.deliveryAgentPhone ?? "",
                })}
              </p>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={t("cancelDialogTitle")}
        description={t("cancelDialogDesc")}
        confirmLabel={t("cancelDialogConfirm")}
        destructive
        isLoading={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate()}
      />

      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("reviewDialogTitle", { pharmacy: pharmacyDisplayName })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <FormField label={t("ratingLabel")}>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    className={`rounded-xl border px-3 py-1.5 text-sm font-semibold ${n <= reviewRating
                        ? "border-amber-400 bg-amber-50 text-amber-700"
                        : "border-slate-200 text-slate-400"
                      }`}
                  >
                    {n} ★
                  </button>
                ))}
              </div>
            </FormField>
            <FormField label={t("experienceLabel")}>
              <Textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={t("experiencePlaceholder")}
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewOpen(false)}>
              {tCommon("cancel")}
            </Button>
            <Button
              disabled={!reviewComment.trim() || reviewMutation.isPending}
              onClick={() => reviewMutation.mutate()}
            >
              {t("submitVerifiedReview")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
