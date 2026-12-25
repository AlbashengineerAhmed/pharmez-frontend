"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  ShoppingBag,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { inventoryApi, ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import { StatCard } from "@/components/shared/StatCard";
import { ChartCard } from "@/components/shared/ChartCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/currency";
import { formatDate, formatDateTime } from "@/utils/date";

export function PharmacyOverviewView() {
  const t = useTranslations("pharmacyPortal.overview");
  const { locale } = useAppLocale();
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");

  const weeklyRevenue = [
    { day: t("daySat"), revenue: 4200, orders: 14 },
    { day: t("daySun"), revenue: 5100, orders: 18 },
    { day: t("dayMon"), revenue: 4850, orders: 16 },
    { day: t("dayTue"), revenue: 6400, orders: 22 },
    { day: t("dayWed"), revenue: 5900, orders: 19 },
    { day: t("dayThu"), revenue: 7350, orders: 26 },
    { day: t("dayFri"), revenue: 6820, orders: 24 },
  ];

  const { data: orders = [] } = useQuery({
    queryKey: ["orders", "pharmacy", pharmacyId],
    queryFn: () => ordersApi.listOrders({ pharmacyId }),
    enabled: Boolean(pharmacyId),
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ["inventory", "low-stock", pharmacyId],
    queryFn: () => inventoryApi.listLowStock(pharmacyId),
    enabled: Boolean(pharmacyId),
  });

  const { data: expiring = [] } = useQuery({
    queryKey: ["inventory", "expiring", pharmacyId],
    queryFn: () => inventoryApi.listExpiring(pharmacyId, 45),
    enabled: Boolean(pharmacyId),
  });

  const pendingOrders = orders.filter((o) =>
    ["pending", "confirmed", "preparing"].includes(o.status)
  );
  const completedOrders = orders.filter((o) => o.status === "delivered");
  const totalSales = orders
    .filter((o) => o.status !== "cancelled" && o.status !== "rejected")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={t("totalOrders")}
          value={orders.length}
          icon={ShoppingBag}
          trend={t("thisWeekTrend")}
        />
        <StatCard
          title={t("pendingPreparing")}
          value={pendingOrders.length}
          subtitle={t("requiresAction")}
          icon={Clock}
        />
        <StatCard
          title={t("completedOrders")}
          value={completedOrders.length}
          icon={CheckCircle2}
          trend={t("fulfillmentRate")}
        />
        <StatCard
          title={t("salesSummary")}
          value={formatCurrency(totalSales, { locale })}
          icon={DollarSign}
          trend={t("vsLastWeek")}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <ChartCard
          title={t("weeklyRevenueTitle")}
          description={t("weeklyRevenueDesc")}
          className="lg:col-span-8"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyRevenue}>
              <defs>
                <linearGradient id="phRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2d5ea8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#2d5ea8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2ddd0" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#2d5ea8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#phRev)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-700" />
                {t("lowStockAlerts", { count: lowStock.length })}
              </h3>
              <Link
                href="/pharmacy/inventory/low-stock"
                className="text-xs font-bold text-amber-900 underline"
              >
                {t("restock")}
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {lowStock.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl bg-white px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-900 truncate max-w-[170px]">
                    {locale === "ar"
                      ? item.medicineNameAr || item.medicineName
                      : item.medicineName}
                  </span>
                  <span className="font-bold text-rose-600">
                    {t("leftCount", { count: item.availableQuantity })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#e2ddd0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {t("expiringTitle", { count: expiring.length })}
              </h3>
              <Link
                href="/pharmacy/inventory/expiring"
                className="text-xs font-bold text-[#2d5ea8] underline"
              >
                {t("inspect")}
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {expiring.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-800 truncate max-w-[160px]">
                    {locale === "ar"
                      ? item.medicineNameAr || item.medicineName
                      : item.medicineName}
                  </span>
                  <span className="text-amber-700 font-semibold">
                    {formatDate(item.nearestExpiryDate, locale)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {t("recentIncoming")}
          </h2>
          <Button asChild size="sm" variant="outline">
            <Link href="/pharmacy/orders">{t("manageAllOrders")}</Link>
          </Button>
        </div>

        <div className="divide-y divide-slate-100">
          {orders.slice(0, 5).map((order) => (
            <div
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-4 py-3.5"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {order.orderNumber} • {order.customerName}
                </p>
                <p className="text-xs text-slate-500">
                  {t("itemsCount", { count: order.items.length })} •{" "}
                  {formatDateTime(order.createdAt, locale)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <CurrencyDisplay
                  amount={order.totalAmount}
                  className="text-sm font-bold text-slate-900"
                />
                <StatusBadge status={order.status} />
                <Button asChild size="sm" variant="soft">
                  <Link href={`/pharmacy/orders/${order.id}`}>{t("open")}</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
