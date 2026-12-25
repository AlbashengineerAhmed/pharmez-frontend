"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  Banknote,
  CheckCircle2,
  Clock,
  Navigation,
  Truck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { deliveryApi, ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { usePreferencesStore } from "@/stores/preferences.store";
import { StatCard } from "@/components/shared/StatCard";
import { ChartCard } from "@/components/shared/ChartCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/currency";

const DELIVERY_WEEK_COUNTS = [
  { key: "daySat", deliveries: 12 },
  { key: "daySun", deliveries: 15 },
  { key: "dayMon", deliveries: 11 },
  { key: "dayTue", deliveries: 18 },
  { key: "dayWed", deliveries: 16 },
  { key: "dayThu", deliveries: 21 },
  { key: "dayFri", deliveries: 14 },
] as const;

export function DeliveryOverviewView() {
  const t = useTranslations("deliveryPortal.overview");
  const { locale } = useAppLocale();
  const currency = usePreferencesStore((s) => s.currency);
  const user = useAuthStore((s) => s.user);
  const agentId = user?.id ?? (isMockApiMode() ? "usr-delivery-1" : "");
  const queryClient = useQueryClient();

  const deliveryWeek = useMemo(
    () =>
      DELIVERY_WEEK_COUNTS.map((d) => ({
        day: t(d.key),
        deliveries: d.deliveries,
      })),
    [t]
  );

  const { data: agent } = useQuery({
    queryKey: ["delivery-agent", agentId],
    queryFn: () => deliveryApi.getMyAgentProfile(agentId),
    enabled: Boolean(agentId),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["orders", "delivery", agentId],
    queryFn: () => ordersApi.listOrders({ deliveryAgentId: agentId }),
    enabled: Boolean(agentId),
  });

  const toggleAvail = useMutation({
    mutationFn: () =>
      deliveryApi.toggleAvailability(
        agent?.id ?? agentId,
        !agent?.isAvailable
      ),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["delivery-agent"] });
      toast.success(updated.isAvailable ? t("nowOnline") : t("nowOffline"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("availError"));
    },
  });

  const deliveredOrders = orders.filter((o) => o.status === "delivered");
  const liveCashCollected = deliveredOrders
    .filter((o) => o.paymentMethod === "cod")
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const completedCount = isMockApiMode()
    ? (agent?.completedDeliveries ?? 318)
    : deliveredOrders.length || (agent?.completedDeliveries ?? 0);
  const cashCollected = isMockApiMode()
    ? (agent?.cashCollectedToday ?? 740)
    : liveCashCollected || (agent?.cashCollectedToday ?? 0);

  const activeAssigned = orders.filter((o) =>
    ["ready_for_pickup", "out_for_delivery"].includes(o.status)
  );

  const vehicleTypeKey = (`vehicle_${agent?.vehicleType ?? "Motorcycle"}`) as
    | "vehicle_Motorcycle"
    | "vehicle_Bicycle"
    | "vehicle_Van";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {t("welcomeCourier", { name: agent?.name ?? t("courierFallback") })}
          </h2>
          <p className="text-xs text-slate-500">
            {t("zoneVehicleMeta", {
              zone: agent?.zone ?? t("defaultZone"),
              vehicle: t(vehicleTypeKey),
              plate: agent?.plateNumber ?? "-",
            })}
          </p>
        </div>
        <label className="flex items-center gap-3 rounded-full border border-[#d8d2c3] bg-[#efece4] px-4 py-2 text-sm font-bold text-[#13294e] cursor-pointer">
          <span>{agent?.isAvailable ? t("onlineForPickups") : t("offline")}</span>
          <Switch
            checked={Boolean(agent?.isAvailable)}
            onCheckedChange={() => toggleAvail.mutate()}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={t("assignedActive")}
          value={activeAssigned.length}
          icon={Truck}
        />
        <StatCard
          title={t("totalCompleted")}
          value={completedCount}
          icon={CheckCircle2}
          trend={t("onTimeTrend", {
            rate: agent?.onTimeRate ?? (isMockApiMode() ? 97.4 : 100),
          })}
        />
        <StatCard
          title={t("cashCollectedToday")}
          value={formatCurrency(cashCollected, { currency, locale })}
          icon={Banknote}
        />
        <StatCard
          title={t("courierRating")}
          value={t("ratingOutOf", {
            rating: agent?.rating ?? (isMockApiMode() ? 4.9 : 5),
          })}
          icon={Clock}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <ChartCard
          title={t("weeklyDeliveriesTitle")}
          description={t("weeklyDeliveriesDesc")}
          className="lg:col-span-6"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deliveryWeek}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2ddd0" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar
                dataKey="deliveries"
                name={t("deliveriesSeries")}
                fill="#2d5ea8"
                radius={[10, 10, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">
              {t("activeDispatchQueue")}
            </h3>
            <Button asChild size="sm" variant="outline">
              <Link href="/delivery/orders">{t("viewAll")}</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {activeAssigned.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {order.orderNumber} •{" "}
                    {locale === "ar" ? order.pharmacyNameAr : order.pharmacyName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {t("dropoffPrefix")} {order.deliveryAddress.street},{" "}
                    {order.deliveryAddress.city}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={order.status} />
                  <CurrencyDisplay
                    amount={order.totalAmount}
                    className="text-xs font-bold text-slate-900"
                  />
                  <Button asChild size="sm">
                    <Link href={`/delivery/orders/${order.id}`}>
                      <Navigation className="h-3.5 w-3.5" />
                      {t("open")}
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
