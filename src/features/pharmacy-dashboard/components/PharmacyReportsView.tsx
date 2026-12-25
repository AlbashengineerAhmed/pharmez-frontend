"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, DollarSign, Download, ShoppingBag, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { ChartCard } from "@/components/shared/ChartCard";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/utils/currency";

const MOCK_MONTHLY_DATA = [
  { month: "Jan", sales: 32400, orders: 118 },
  { month: "Feb", sales: 36800, orders: 132 },
  { month: "Mar", sales: 41200, orders: 151 },
  { month: "Apr", sales: 45900, orders: 169 },
  { month: "May", sales: 49300, orders: 184 },
  { month: "Jun", sales: 54200, orders: 205 },
];

export function PharmacyReportsView() {
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");

  const { data: orders = [] } = useQuery({
    queryKey: ["orders", "pharmacy", pharmacyId],
    queryFn: () => ordersApi.listOrders({ pharmacyId }),
    enabled: Boolean(pharmacyId) && !isMockApiMode(),
  });

  const { chartData, totalRevenue, totalOrders, avgOrderValue, rxShare } = useMemo(() => {
    if (isMockApiMode()) {
      return {
        chartData: MOCK_MONTHLY_DATA,
        totalRevenue: 259800,
        totalOrders: 959,
        avgOrderValue: 271,
        rxShare: "89.5%",
      };
    }
    const activeOrders = orders.filter(
      (o) => o.status !== "cancelled" && o.status !== "rejected"
    );
    const rev = activeOrders.reduce((s, o) => s + o.totalAmount, 0);
    const rxCount = activeOrders.filter((o) => Boolean(o.prescriptionId)).length;
    const monthsMap = new Map<string, { month: string; sales: number; orders: number }>();
    for (const o of activeOrders) {
      const m = new Date(o.createdAt).toLocaleString("en-US", { month: "short" });
      const cur = monthsMap.get(m) ?? { month: m, sales: 0, orders: 0 };
      cur.sales += o.totalAmount;
      cur.orders += 1;
      monthsMap.set(m, cur);
    }
    return {
      chartData:
        monthsMap.size > 0
          ? Array.from(monthsMap.values())
          : [{ month: "Current", sales: rev, orders: activeOrders.length }],
      totalRevenue: rev,
      totalOrders: activeOrders.length,
      avgOrderValue: activeOrders.length ? Math.round(rev / activeOrders.length) : 0,
      rxShare: activeOrders.length
        ? `${Math.round((rxCount / activeOrders.length) * 100)}%`
        : "0%",
    };
  }, [orders]);

  const handleDownload = () => {
    const csv = [
      "Month,Sales_EGP,Orders",
      ...chartData.map((d) => `${d.month},${d.sales},${d.orders}`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pharmacy-sales-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Sales report exported to CSV");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Sales &amp; Financial Reports
          </h2>
          <p className="text-sm text-slate-500">
            Track gross revenue, average basket value, and order velocity.
          </p>
        </div>
        <Button onClick={handleDownload}>
          <Download className="h-4 w-4" />
          Export Report CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Gross Revenue"
          value={formatCurrency(totalRevenue)}
          icon={DollarSign}
          trend={isMockApiMode() ? "+16.4% YoY" : undefined}
        />
        <StatCard title="Total Orders" value={totalOrders} icon={ShoppingBag} />
        <StatCard
          title="Avg Order Value"
          value={formatCurrency(avgOrderValue)}
          icon={TrendingUp}
        />
        <StatCard title="Rx Share" value={rxShare} icon={BarChart3} />
      </div>

      <ChartCard
        title="Monthly Sales Revenue (EGP)"
        description="Gross merchandise value across OTC and Rx categories"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2ddd0" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="sales" fill="#2d5ea8" radius={[10, 10, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
