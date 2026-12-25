"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Eye, X } from "lucide-react";
import { toast } from "sonner";
import { ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import type { Order, OrderStatus } from "@/types";
import { getAllowedPharmacyTransitions } from "@/features/orders/domain/order-rules";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/utils/date";

export function PharmacyOrdersView() {
  const t = useTranslations("pharmacyPortal.orders");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");
  const queryClient = useQueryClient();

  const [tab, setTab] = useState("all");
  const [rejectTarget, setRejectTarget] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState(() => t("defaultRejectReason"));

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", "pharmacy", pharmacyId],
    queryFn: () => ordersApi.listOrders({ pharmacyId }),
    enabled: Boolean(pharmacyId),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      orderId,
      status,
      note,
    }: {
      orderId: string;
      status: OrderStatus;
      note?: string;
    }) => ordersApi.updateOrderStatus(orderId, status, note),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setRejectTarget(null);
      toast.success(
        t("statusUpdatedToast", {
          orderNumber: updated.orderNumber,
          status: tStatus(updated.status),
        })
      );
    },
    onError: (err: Error) => {
      toast.error(err.message || t("statusUpdateError"));
    },
  });

  const filtered = orders.filter((o) => (tab === "all" ? true : o.status === tab));

  const columns: DataTableColumn<Order>[] = [
    {
      key: "orderNumber",
      header: t("colOrder"),
      cell: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.orderNumber}</p>
          <p className="text-xs text-slate-500">
            {formatDateTime(r.createdAt, locale)}
          </p>
        </div>
      ),
      exportValue: (r) => r.orderNumber,
    },
    {
      key: "customer",
      header: t("colCustomer"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.customerName}</p>
          <p className="text-xs text-slate-500">{r.customerPhone}</p>
        </div>
      ),
      exportValue: (r) => r.customerName,
    },
    {
      key: "total",
      header: t("colTotal"),
      cell: (r) => <CurrencyDisplay amount={r.totalAmount} className="font-bold" />,
      exportValue: (r) => r.totalAmount,
    },
    {
      key: "status",
      header: t("colStatus"),
      cell: (r) => <StatusBadge status={r.status} />,
      exportValue: (r) => r.status,
    },
    {
      key: "actions",
      header: t("colActions"),
      cell: (r) => {
        const nextTransitions = getAllowedPharmacyTransitions(r.status);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {nextTransitions.includes("confirmed") && (
              <Button
                size="sm"
                onClick={() =>
                  statusMutation.mutate({ orderId: r.id, status: "confirmed" })
                }
              >
                <Check className="h-3.5 w-3.5" />
                {t("accept")}
              </Button>
            )}
            {nextTransitions.includes("rejected") && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  setRejectReason(t("defaultRejectReason"));
                  setRejectTarget(r);
                }}
              >
                <X className="h-3.5 w-3.5" />
                {t("reject")}
              </Button>
            )}
            {nextTransitions.includes("preparing") && (
              <Button
                size="sm"
                variant="soft"
                onClick={() =>
                  statusMutation.mutate({ orderId: r.id, status: "preparing" })
                }
              >
                {t("startPreparing")}
              </Button>
            )}
            {nextTransitions.includes("ready_for_pickup") && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  statusMutation.mutate({
                    orderId: r.id,
                    status: "ready_for_pickup",
                  })
                }
              >
                {t("markReady")}
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link href={`/pharmacy/orders/${r.id}`}>
                <Eye className="h-3.5 w-3.5" />
                {t("details")}
              </Link>
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("title")}</h2>
        <p className="text-sm text-slate-500">{t("subtitle")}</p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all">
            {t("tabAll", { count: orders.length })}
          </TabsTrigger>
          <TabsTrigger value="pending">{t("tabPending")}</TabsTrigger>
          <TabsTrigger value="confirmed">{t("tabConfirmed")}</TabsTrigger>
          <TabsTrigger value="preparing">{t("tabPreparing")}</TabsTrigger>
          <TabsTrigger value="ready_for_pickup">{t("tabReady")}</TabsTrigger>
          <TabsTrigger value="out_for_delivery">
            {t("tabOutForDelivery")}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        exportFilename="pharmacy-orders"
      />

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("rejectDialogTitle", {
                orderNumber: rejectTarget?.orderNumber ?? "",
              })}
            </DialogTitle>
          </DialogHeader>
          <Input
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder={t("rejectReasonPlaceholder")}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              {t("cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                rejectTarget &&
                statusMutation.mutate({
                  orderId: rejectTarget.id,
                  status: "rejected",
                  note: rejectReason,
                })
              }
            >
              {t("confirmRejection")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
