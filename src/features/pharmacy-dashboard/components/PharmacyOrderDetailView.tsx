"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Truck } from "lucide-react";
import { toast } from "sonner";
import { deliveryApi, ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { getAllowedPharmacyTransitions } from "@/features/orders/domain/order-rules";
import type { OrderStatus } from "@/types";
import { OrderTimeline } from "@/components/shared/OrderTimeline";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function PharmacyOrderDetailView({ orderId }: { orderId: string }) {
  const t = useTranslations("pharmacyPortal.orderDetail");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [selectedCourierUserId, setSelectedCourierUserId] = useState("");

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => ordersApi.getOrderById(orderId),
  });

  const { data: couriers = [] } = useQuery({
    queryKey: ["delivery-agents-raw"],
    queryFn: () => deliveryApi.listDeliveryAgentsRaw(),
    enabled: !isMockApiMode(),
  });

  const statusMutation = useMutation({
    mutationFn: ({ status, note }: { status: OrderStatus; note?: string }) =>
      ordersApi.updateOrderStatus(orderId, status, note),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success(
        t("movedToStatusToast", { status: tStatus(updated.status) })
      );
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { message?: string })?.message ?? t("statusTransitionFailed")
      );
    },
  });

  const assignMutation = useMutation({
    mutationFn: (courierUserId: string) =>
      deliveryApi.assignTask(orderId, courierUserId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success(t("courierDispatchedToast"));
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { message?: string })?.message ?? t("courierAssignmentFailed")
      );
    },
  });

  if (isLoading || !order) {
    return <LoadingSkeleton variant="detail" />;
  }

  const nextTransitions = getAllowedPharmacyTransitions(order.status);
  const chosenCourier = selectedCourierUserId || couriers[0]?.userId || "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/pharmacy/orders">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              {t("back")}
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {order.orderNumber}
            </h2>
            <p className="text-xs text-slate-500">
              {t("customerMeta", {
                name: order.customerName,
                phone: order.customerPhone,
              })}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          {nextTransitions.map((nextStatus) => (
            <Button
              key={nextStatus}
              size="sm"
              variant={nextStatus === "rejected" ? "destructive" : "default"}
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ status: nextStatus })}
            >
              {t("moveToStatus", { status: tStatus(nextStatus) })}
            </Button>
          ))}
        </div>
      </div>

      {!isMockApiMode() &&
        order.status === "ready_for_pickup" &&
        !order.deliveryAgentId &&
        couriers.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#2d5ea8]/25 bg-[#eaf0fa] p-5">
            <div className="flex items-center gap-3">
              <Truck className="h-5 w-5 text-[#2d5ea8]" />
              <div>
                <p className="text-sm font-bold text-[#13294e]">
                  {t("readyForDispatchTitle")}
                </p>
                <p className="text-xs text-[#1c3d72]">
                  {t("readyForDispatchDesc")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select value={chosenCourier} onValueChange={setSelectedCourierUserId}>
                <SelectTrigger className="w-56 bg-white">
                  <SelectValue placeholder={t("chooseCourierPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {couriers.map((c) => (
                    <SelectItem key={c.userId} value={c.userId}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                disabled={!chosenCourier || assignMutation.isPending}
                onClick={() => assignMutation.mutate(chosenCourier)}
              >
                {t("dispatchCourier")}
              </Button>
            </div>
          </div>
        )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <OrderTimeline currentStatus={order.status} events={order.timeline} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            {t("dispensingItems")}
          </h3>
          {order.items.map((item) => (
            <div
              key={item.medicineId}
              className="flex justify-between border-b border-slate-100 py-2.5 text-sm last:border-0"
            >
              <span>
                {item.quantity}x{" "}
                {locale === "ar"
                  ? item.medicineNameAr || item.medicineName
                  : item.medicineName}{" "}
                ({item.packSize})
              </span>
              <CurrencyDisplay amount={item.totalPrice} className="font-bold" />
            </div>
          ))}
          <div className="flex justify-between pt-2 text-base font-bold">
            <span>{t("total")}</span>
            <CurrencyDisplay amount={order.totalAmount} className="text-[#2d5ea8]" />
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-2 text-sm">
          <h3 className="text-base font-bold text-slate-900">
            {t("deliveryAndPayment")}
          </h3>
          <p className="text-slate-600">
            {t("addressLabel")} {order.deliveryAddress.building}{" "}
            {order.deliveryAddress.street}, {order.deliveryAddress.city},{" "}
            {order.deliveryAddress.governorate}
          </p>
          <p className="text-slate-600">
            {t("paymentLabel")}{" "}
            <span className="font-bold uppercase">
              {t(`paymentMethods.${order.paymentMethod}`)}
            </span>{" "}
            ({tStatus(order.paymentStatus)})
          </p>
          {order.deliveryAgentName && (
            <p className="text-slate-700 font-semibold">
              {t("assignedCourier", {
                name: order.deliveryAgentName,
                phone: order.deliveryAgentPhone ?? "",
              })}
            </p>
          )}
          {order.prescriptionId && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">
              {t("attachedPrescription", { id: order.prescriptionId })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
