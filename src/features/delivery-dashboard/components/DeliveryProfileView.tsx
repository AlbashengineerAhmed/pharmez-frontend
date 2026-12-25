"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Award, CheckCircle2, Clock, Truck } from "lucide-react";
import { deliveryApi, ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { usePreferencesStore } from "@/stores/preferences.store";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/currency";

export function DeliveryProfileView() {
  const t = useTranslations("deliveryPortal.profile");
  const { locale } = useAppLocale();
  const currency = usePreferencesStore((s) => s.currency);
  const user = useAuthStore((s) => s.user);
  const agentId = user?.id ?? (isMockApiMode() ? "usr-delivery-1" : "");

  const { data: agent } = useQuery({
    queryKey: ["delivery-agent", agentId],
    queryFn: () => deliveryApi.getMyAgentProfile(agentId),
    enabled: Boolean(agentId),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["orders", "delivery", agentId],
    queryFn: () => ordersApi.listOrders({ deliveryAgentId: agentId }),
    enabled: Boolean(agentId) && !isMockApiMode(),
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

  const vehicleTypeKey = (`vehicle_${agent?.vehicleType ?? "Motorcycle"}`) as
    | "vehicle_Motorcycle"
    | "vehicle_Bicycle"
    | "vehicle_Van";

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2d5ea8] text-xl font-bold text-white shadow-sm">
              {(agent?.name ?? user?.name ?? "CO").slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {agent?.name ??
                  user?.name ??
                  (isMockApiMode() ? t("mockCourierName") : t("courierFallback"))}
              </h2>
              <p className="text-xs text-slate-500">
                {agent?.email} • {agent?.phone}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge>{t(vehicleTypeKey)}</Badge>
                <Badge variant="lemon">
                  {t("plateBadge", { plate: agent?.plateNumber ?? "-" })}
                </Badge>
                <Badge variant="secondary">
                  {t("zoneBadge", { zone: agent?.zone ?? "-" })}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          title={t("completedDeliveries")}
          value={completedCount}
          icon={CheckCircle2}
        />
        <StatCard
          title={t("onTimeSlaRate")}
          value={t("percentValue", {
            value: agent?.onTimeRate ?? (isMockApiMode() ? 97.4 : 100),
          })}
          icon={Clock}
        />
        <StatCard
          title={t("avgCustomerRating")}
          value={t("ratingOutOf", {
            rating: agent?.rating ?? (isMockApiMode() ? 4.9 : 5),
          })}
          icon={Award}
        />
        <StatCard
          title={t("cashCollectedToday")}
          value={formatCurrency(cashCollected, { currency, locale })}
          icon={Truck}
        />
      </div>
    </div>
  );
}
