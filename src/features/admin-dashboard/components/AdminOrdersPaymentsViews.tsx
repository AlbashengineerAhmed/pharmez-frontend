"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ordersApi, paymentsApi } from "@/services/api";
import type { Order, OrderStatus, PaymentMethod, PaymentTransaction } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { formatDateTime } from "@/utils/date";

export function AdminOrdersView() {
  const t = useTranslations("adminPortal.ordersPayments");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin-orders", statusFilter],
    queryFn: () =>
      ordersApi.listOrders({
        status: statusFilter === "all" ? undefined : (statusFilter as OrderStatus),
      }),
  });

  const overrideMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      ordersApi.updateOrderStatus(id, status, t("updatedByAdminNote")),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success(
        t("orderStatusUpdated", {
          orderNumber: updated.orderNumber,
          status: tStatus(updated.status),
        })
      );
    },
  });

  const columns: DataTableColumn<Order>[] = [
    {
      key: "order",
      header: t("colOrder"),
      cell: (o) => (
        <div>
          <p className="font-bold text-slate-900">{o.orderNumber}</p>
          <p className="text-xs text-slate-500">{formatDateTime(o.createdAt, locale)}</p>
        </div>
      ),
      exportValue: (o) => o.orderNumber,
    },
    { key: "customer", header: t("colCustomer"), cell: (o) => o.customerName },
    {
      key: "pharmacy",
      header: t("colPharmacy"),
      cell: (o) => (locale === "ar" ? o.pharmacyNameAr : o.pharmacyName),
    },
    {
      key: "total",
      header: t("colAmount"),
      cell: (o) => <CurrencyDisplay amount={o.totalAmount} className="font-bold" />,
      exportValue: (o) => o.totalAmount,
    },
    {
      key: "status",
      header: tCommon("status"),
      cell: (o) => <StatusBadge status={o.status} />,
      exportValue: (o) => o.status,
    },
    {
      key: "override",
      header: t("colAdminAction"),
      cell: (o) => (
        <Select
          value={o.status}
          onValueChange={(next) =>
            overrideMutation.mutate({ id: o.id, status: next as OrderStatus })
          }
        >
          <SelectTrigger className="h-9 w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">{tStatus("pending")}</SelectItem>
            <SelectItem value="confirmed">{tStatus("confirmed")}</SelectItem>
            <SelectItem value="preparing">{tStatus("preparing")}</SelectItem>
            <SelectItem value="ready_for_pickup">{tStatus("ready_for_pickup")}</SelectItem>
            <SelectItem value="out_for_delivery">{tStatus("out_for_delivery")}</SelectItem>
            <SelectItem value="delivered">{tStatus("delivered")}</SelectItem>
            <SelectItem value="cancelled">{tStatus("cancelled")}</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t("ordersTitle")}</h2>
          <p className="text-sm text-slate-500">{t("ordersSubtitle")}</p>
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allStatuses")}</SelectItem>
            <SelectItem value="pending">{tStatus("pending")}</SelectItem>
            <SelectItem value="preparing">{tStatus("preparing")}</SelectItem>
            <SelectItem value="out_for_delivery">{tStatus("out_for_delivery")}</SelectItem>
            <SelectItem value="delivered">{tStatus("delivered")}</SelectItem>
            <SelectItem value="cancelled">{tStatus("cancelled")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        data={orders}
        columns={columns}
        rowKey={(o) => o.id}
        isLoading={isLoading}
        exportFilename="admin-orders"
      />
    </div>
  );
}

export function AdminPaymentsView() {
  const t = useTranslations("adminPortal.ordersPayments");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();
  const [refundTarget, setRefundTarget] = useState<PaymentTransaction | null>(null);
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState(() => t("defaultRefundReason"));

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => paymentsApi.listPayments(),
  });

  const refundMutation = useMutation({
    mutationFn: () =>
      paymentsApi.issueRefund(
        refundTarget!.id,
        Number(refundAmount),
        refundReason
      ),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit-logs"] });
      setRefundTarget(null);
      toast.success(t("refundProcessed", { orderNumber: updated.orderNumber }));
    },
  });

  const methodLabels: Record<PaymentMethod, string> = {
    card: t("methodCard"),
    wallet: t("methodWallet"),
    cod: t("methodCod"),
  };

  const columns: DataTableColumn<PaymentTransaction>[] = [
    { key: "ref", header: t("colGatewayRef"), cell: (p) => p.gatewayRef },
    { key: "order", header: t("colOrder"), cell: (p) => p.orderNumber },
    { key: "customer", header: t("colCustomer"), cell: (p) => p.customerName },
    {
      key: "method",
      header: t("colMethod"),
      cell: (p) => (
        <span className="uppercase font-bold text-xs">{methodLabels[p.method] ?? p.method}</span>
      ),
    },
    {
      key: "amount",
      header: t("colAmount"),
      cell: (p) => <CurrencyDisplay amount={p.amount} className="font-bold" />,
    },
    {
      key: "refunded",
      header: t("colRefunded"),
      cell: (p) => <CurrencyDisplay amount={p.refundedAmount} />,
    },
    {
      key: "status",
      header: tCommon("status"),
      cell: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: "actions",
      header: t("colRefund"),
      cell: (p) => (
        <Button
          size="sm"
          variant="outline"
          disabled={p.status === "refunded" || p.status === "pending"}
          onClick={() => {
            setRefundTarget(p);
            setRefundAmount(p.amount - p.refundedAmount);
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t("refundButton")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("paymentsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("paymentsSubtitle")}</p>
      </div>

      <DataTable
        data={payments}
        columns={columns}
        rowKey={(p) => p.id}
        isLoading={isLoading}
        exportFilename="admin-payments"
      />

      <Dialog
        open={Boolean(refundTarget)}
        onOpenChange={(o) => !o && setRefundTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("issueRefundTitle", { orderNumber: refundTarget?.orderNumber ?? "" })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <FormField label={t("refundAmountLabel")} required>
              <Input
                type="number"
                value={refundAmount}
                onChange={(e) => setRefundAmount(Number(e.target.value))}
              />
            </FormField>
            <FormField label={t("refundReasonLabel")} required>
              <Input
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
              />
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundTarget(null)}>
              {tCommon("cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={refundMutation.isPending}
              onClick={() => refundMutation.mutate()}
            >
              {t("confirmRefund")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
