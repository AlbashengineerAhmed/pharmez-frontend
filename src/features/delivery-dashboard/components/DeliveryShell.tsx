"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { History, LayoutDashboard, PackageCheck, Truck, User } from "lucide-react";
import {
  DashboardSidebar,
  type SidebarNavGroup,
} from "@/components/shared/DashboardSidebar";
import { DashboardHeader } from "@/components/shared/DashboardHeader";
import { RoleGuard } from "@/components/shared/RoleGuard";
import { useAuthStore } from "@/stores/auth.store";

export function DeliveryShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const t = useTranslations("deliveryPortal.shell");

  const navGroups: SidebarNavGroup[] = useMemo(
    () => [
      {
        title: t("groupDispatch"),
        items: [
          { href: "/delivery/dashboard", label: t("overview"), icon: LayoutDashboard },
          { href: "/delivery/orders", label: t("assignedOrders"), icon: Truck },
          { href: "/delivery/history", label: t("deliveryHistory"), icon: History },
          { href: "/delivery/profile", label: t("agentProfileStats"), icon: User },
        ],
      },
    ],
    [t]
  );

  return (
    <RoleGuard>
      <div className="flex min-h-screen bg-slate-50">
        <DashboardSidebar
          portalName={user?.name ?? t("portalFallbackName")}
          portalBadge={t("portalBadge")}
          groups={navGroups}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <div className="flex flex-1 flex-col min-w-0">
          <DashboardHeader
            title={t("headerTitle")}
            subtitle={t("headerSubtitle")}
            onOpenMobileMenu={() => setMobileOpen(true)}
            notificationHref="/delivery/orders"
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
}
export { PackageCheck };
