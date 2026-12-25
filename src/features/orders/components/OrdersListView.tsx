"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ordersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { OrderCard } from "@/components/shared/OrderCard";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { OrderStatus } from "@/types";

export function OrdersListView() {
  const t = useTranslations("ordersPage");
  const user = useAuthStore((s) => s.user);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", "customer", user?.id],
    queryFn: () =>
      ordersApi.listOrders({ customerId: user?.id ?? "usr-customer-1" }),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const filtered = orders.filter((o) => {
    if (statusFilter === "all") return true;
    if (statusFilter === "active") {
      return !["delivered", "cancelled", "rejected"].includes(o.status);
    }
    return o.status === (statusFilter as OrderStatus);
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("title")}
        subtitle={t("subtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("title") },
        ]}
      />

      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="all">{t("allTab", { count: orders.length })}</TabsTrigger>
          <TabsTrigger value="active">{t("activeTab")}</TabsTrigger>
          <TabsTrigger value="delivered">{t("deliveredTab")}</TabsTrigger>
          <TabsTrigger value="cancelled">{t("cancelledTab")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {isLoading ? (
        <LoadingSkeleton variant="cards" count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyDesc")}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
