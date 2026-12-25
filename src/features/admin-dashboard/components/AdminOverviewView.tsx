"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  ClipboardCheck,
  DollarSign,
  ShoppingBag,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ordersApi, pharmaciesApi, usersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { StatCard } from "@/components/shared/StatCard";
import { ChartCard } from "@/components/shared/ChartCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/currency";
import { formatDateTime } from "@/utils/date";

export function AdminOverviewView() {
  const t = useTranslations("adminPortal.overview");
  const { locale } = useAppLocale();

  const gmvTrend = [
    { month: t("monthJan"), gmv: 142000, orders: 510 },
    { month: t("monthFeb"), gmv: 168000, orders: 605 },
    { month: t("monthMar"), gmv: 194000, orders: 720 },
    { month: t("monthApr"), gmv: 221000, orders: 812 },
    { month: t("monthMay"), gmv: 248000, orders: 904 },
    { month: t("monthJun"), gmv: 289000, orders: 1042 },
  ];

  const ordersByCategory = [
    { category: t("catVitamins"), count: 310 },
    { category: t("catCardiology"), count: 240 },
    { category: t("catColdFlu"), count: 295 },
    { category: t("catSkinCare"), count: 190 },
    { category: t("catDiabetes"), count: 165 },
  ];

  const { data: users = [] } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => usersApi.listUsers(),
  });

  const { data: pharmacies = [] } = useQuery({
    queryKey: ["admin-pharmacies"],
    queryFn: () => pharmaciesApi.listPharmacies({ adminView: true }),
  });

  const { data: applications = [] } = useQuery({
    queryKey: ["admin-applications"],
    queryFn: () => pharmaciesApi.listApplications(),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => ordersApi.listOrders(),
  });

  const pendingApps = applications.filter((a) => a.status === "pending");
  const baseOrdersSum = orders.reduce((s, o) => s + o.totalAmount, 0);
  const totalGmv = isMockApiMode() ? baseOrdersSum + 289000 : baseOrdersSum;
  const totalOrdersCount = isMockApiMode() ? orders.length + 1038 : orders.length;
  const totalUsersCount = isMockApiMode() ? users.length + 4240 : users.length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title={t("platformGmv")}
          value={formatCurrency(totalGmv, { locale })}
          icon={DollarSign}
          trend={isMockApiMode() ? t("gmvTrend") : undefined}
        />
        <StatCard
          title={t("totalOrders")}
          value={totalOrdersCount}
          icon={ShoppingBag}
          trend={isMockApiMode() ? t("ordersTrend") : undefined}
        />
        <StatCard
          title={t("registeredUsers")}
          value={totalUsersCount}
          icon={Users}
        />
        <StatCard
          title={t("activePharmacies")}
          value={pharmacies.length}
          icon={Building2}
        />
        <StatCard
          title={t("pendingRequests")}
          value={pendingApps.length}
          subtitle={t("awaitingAudit")}
          icon={ClipboardCheck}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <ChartCard
          title={t("salesGmvTitle")}
          description={t("salesGmvDesc")}
          className="lg:col-span-7"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={gmvTrend}>
              <defs>
                <linearGradient id="admGmv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2d5ea8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#2d5ea8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2ddd0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="gmv"
                name={t("chartGmvSeries")}
                stroke="#2d5ea8"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#admGmv)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={t("ordersByCatTitle")}
          description={t("ordersByCatDesc")}
          className="lg:col-span-5"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ordersByCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2ddd0" />
              <XAxis dataKey="category" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar
                dataKey="count"
                name={t("chartOrdersSeries")}
                fill="#ffb000"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Pending Pharmacy Applications */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {t("pendingAppsTitle", { count: pendingApps.length })}
            </h2>
            <p className="text-xs text-slate-500">
              {t("pendingAppsDesc")}
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/admin/pharmacy-requests">{t("reviewAllRequests")}</Link>
          </Button>
        </div>

        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {locale === "ar" && app.pharmacyNameAr ? app.pharmacyNameAr : app.pharmacyName} • {app.city}, {app.governorate}
                </p>
                <p className="text-xs text-slate-500">
                  {t("appMeta", {
                    owner: app.ownerName,
                    license: app.licenseNumber,
                    date: formatDateTime(app.submittedAt, locale),
                  })}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <StatusBadge status={app.status} />
                <Button asChild size="sm" variant="outline">
                  <Link href="/admin/pharmacy-requests">{t("inspect")}</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
