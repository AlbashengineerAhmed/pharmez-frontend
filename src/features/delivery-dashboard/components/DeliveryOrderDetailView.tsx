"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MapPin,
  PackageCheck,
  Phone,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { deliveryApi, ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { getAllowedDeliveryTransitions } from "@/features/orders/domain/order-rules";
import type { OrderStatus } from "@/types";
import { OrderTimeline } from "@/components/shared/OrderTimeline";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type FailReasonKey = "failReason_unavailable" | "failReason_unreachable" | "failReason_refusedCod";

export function DeliveryOrderDetailView({ orderId }: { orderId: string }) {
  const t = useTranslations("deliveryPortal.orderDetail");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [failOpen, setFailOpen] = useState(false);
  const [failReason, setFailReason] = useState<FailReasonKey>("failReason_unavailable");
  const [failNote, setFailNote] = useState("");

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => ordersApi.getOrderById(orderId),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ status, note }: { status: OrderStatus; note?: string }) => {
      if (!isMockApiMode()) {
        if (status === "out_for_delivery") {
          await deliveryApi.pickupTaskByOrder(orderId);
          return ordersApi.getOrderById(orderId);
        }
        if (status === "delivered") {
          await deliveryApi.deliverTaskByOrder(orderId, note);
          return ordersApi.getOrderById(orderId);
        }
        if (status === "failed_delivery") {
          await deliveryApi.failTaskByOrder(
            orderId,
            note || t("defaultFailNote")
          );
          return ordersApi.getOrderById(orderId);
        }
      }
      return ordersApi.updateOrderStatus(orderId, status, note);
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["delivery-agent"] });
      setFailOpen(false);
      toast.success(
        t("statusUpdatedToast", { status: tStatus(updated.status) })
      );
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { message?: string })?.message ?? t("statusUpdateError")
      );
    },
  });

  if (isLoading || !order) return <LoadingSkeleton variant="detail" />;

  const nextTransitions = getAllowedDeliveryTransitions(order.status);
  const mapQuery = encodeURIComponent(
    `${order.deliveryAddress.building} ${order.deliveryAddress.street}, ${order.deliveryAddress.city}, ${order.deliveryAddress.governorate}`
  );
  const mapHref =
    order.deliveryAddress.lat && order.deliveryAddress.lng
      ? `https://www.google.com/maps/search/?api=1&query=${order.deliveryAddress.lat},${order.deliveryAddress.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild size="sm" variant="outline">
            <Link href="/delivery/orders">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              {t("back")}
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {order.orderNumber}
            </h2>
            <p className="text-xs text-slate-500">
              {t("itemsCount", { count: order.items.length })} •{" "}
              <CurrencyDisplay amount={order.totalAmount} className="font-bold" /> (
              {t(`paymentMethod_${order.paymentMethod}`)})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          {nextTransitions.includes("out_for_delivery") && (
            <Button
              onClick={() =>
                statusMutation.mutate({
                  status: "out_for_delivery",
                  note: t("pickupConfirmedNote"),
                })
              }
            >
              <PackageCheck className="h-4 w-4" />
              {t("confirmPickup")}
            </Button>
          )}
          {nextTransitions.includes("delivered") && (
            <Button
              onClick={() =>
                statusMutation.mutate({
                  status: "delivered",
                  note: t("deliveredNote"),
                })
              }
            >
              <CheckCircle2 className="h-4 w-4" />
              {t("confirmDelivery")}
            </Button>
          )}
          {nextTransitions.includes("failed_delivery") && (
            <Button variant="destructive" onClick={() => setFailOpen(true)}>
              <AlertTriangle className="h-4 w-4" />
              {t("reportFailedDelivery")}
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <OrderTimeline
          currentStatus={order.status}
          events={order.timeline}
          locale={locale}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pickup Pharmacy Card */}
        <div className="rounded-3xl border border-[#e2ddd0] bg-white p-6 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Store className="h-5 w-5 text-[#2d5ea8]" />
            {t("pickupPharmacy")}
          </h3>
          <p className="text-sm font-bold text-[#2d5ea8]">
            {locale === "ar" ? order.pharmacyNameAr : order.pharmacyName}
          </p>
          <p className="text-sm text-slate-600">{order.pharmacyAddress}</p>
          <Button asChild size="sm" variant="outline">
            <a href={`tel:${order.pharmacyPhone}`}>
              <Phone className="h-4 w-4" />
              {t("callPharmacy", { phone: order.pharmacyPhone })}
            </a>
          </Button>
        </div>

        {/* Customer Address & Navigation Card */}
        <div className="rounded-3xl border border-[#e2ddd0] bg-white p-6 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MapPin className="h-5 w-5 text-[#2d5ea8]" />
            {t("customerDropoff")}
          </h3>
          <p className="text-sm font-bold text-slate-900">{order.customerName}</p>
          <p className="text-sm text-slate-600">
            {t("buildingPrefix", { building: order.deliveryAddress.building })}{" "}
            {order.deliveryAddress.street}, {order.deliveryAddress.city},{" "}
            {order.deliveryAddress.governorate}
          </p>
          {order.deliveryAddress.notes && (
            <p className="rounded-2xl bg-amber-50 p-2.5 text-xs text-amber-900">
              {t("addressNote", { note: order.deliveryAddress.notes })}
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild size="sm">
              <a href={mapHref} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                {t("openGoogleMaps")}
              </a>
            </Button>
            <Button asChild size="sm" variant="outline">
              <a href={`tel:${order.customerPhone}`}>
                <Phone className="h-4 w-4" />
                {t("contactCustomer", { phone: order.customerPhone })}
              </a>
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={failOpen} onOpenChange={setFailOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("reportFailedTitle")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <FormField label={t("failureReasonLabel")} required>
              <Select
                value={failReason}
                onValueChange={(v) => setFailReason(v as FailReasonKey)}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="failReason_unavailable">
                    {t("failReason_unavailable")}
                  </SelectItem>
                  <SelectItem value="failReason_unreachable">
                    {t("failReason_unreachable")}
                  </SelectItem>
                  <SelectItem value="failReason_refusedCod">
                    {t("failReason_refusedCod")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t("additionalNotesLabel")}>
              <Textarea
                value={failNote}
                onChange={(e) => setFailNote(e.target.value)}
                placeholder={t("additionalNotesPlaceholder")}
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFailOpen(false)}>
              {tCommon("cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                statusMutation.mutate({
                  status: "failed_delivery",
                  note: `${t(failReason)}${failNote ? ` — ${failNote}` : ""}`,
                })
              }
            >
              {t("submitFailureReport")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
