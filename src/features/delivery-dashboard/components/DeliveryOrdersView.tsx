"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Navigation } from "lucide-react";
import { ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import type { Order } from "@/types";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Button } from "@/components/ui/button";

export function DeliveryOrdersView({ historyOnly = false }: { historyOnly?: boolean }) {
  const t = useTranslations("deliveryPortal.orders");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const user = useAuthStore((s) => s.user);
  const agentId = user?.id ?? (isMockApiMode() ? "usr-delivery-1" : "");

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", "delivery", agentId],
    queryFn: () => ordersApi.listOrders({ deliveryAgentId: agentId }),
    enabled: Boolean(agentId),
  });

  const rows = historyOnly
    ? orders.filter((o) => ["delivered", "failed_delivery", "cancelled"].includes(o.status))
    : orders.filter((o) => ["ready_for_pickup", "out_for_delivery"].includes(o.status));

  const columns: DataTableColumn<Order>[] = [
    {
      key: "order",
      header: t("colOrder"),
      cell: (r) => (
        <div>
          <p className="font-bold text-slate-900">{r.orderNumber}</p>
          <p className="text-xs text-slate-500">
            {locale === "ar" ? r.pharmacyNameAr : r.pharmacyName}
          </p>
        </div>
      ),
      exportValue: (r) => r.orderNumber,
    },
    {
      key: "customer",
      header: t("colCustomerAddress"),
      cell: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.customerName}</p>
          <p className="text-xs text-slate-500">
            {r.deliveryAddress.street}, {r.deliveryAddress.city}
          </p>
        </div>
      ),
      exportValue: (r) => r.customerName,
    },
    {
      key: "payment",
      header: t("colPayment"),
      cell: (r) => (
        <div>
          <CurrencyDisplay amount={r.totalAmount} className="font-bold" />
          <p className="text-[11px] uppercase text-slate-500">
            {t(`paymentMethod_${r.paymentMethod}`)} • {tStatus(r.paymentStatus)}
          </p>
        </div>
      ),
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
      cell: (r) => (
        <Button asChild size="sm">
          <Link href={`/delivery/orders/${r.id}`}>
            <Navigation className="h-3.5 w-3.5" />
            {t("manage")}
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          {historyOnly ? t("historyTitle") : t("assignedTitle")}
        </h2>
        <p className="text-sm text-slate-500">
          {historyOnly ? t("historySubtitle") : t("assignedSubtitle")}
        </p>
      </div>

      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        exportFilename={historyOnly ? "delivery-history" : "assigned-deliveries"}
      />
    </div>
  );
}
