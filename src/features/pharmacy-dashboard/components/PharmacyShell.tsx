"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  BadgePercent,
  BarChart3,
  Boxes,
  ClockAlert,
  FileCheck2,
  LayoutDashboard,
  MessageSquare,
  Pill,
  ShoppingBag,
  Star,
  Store,
  Users,
} from "lucide-react";
import {
  DashboardSidebar,
  type SidebarNavGroup,
} from "@/components/shared/DashboardSidebar";
import { DashboardHeader } from "@/components/shared/DashboardHeader";
import { RoleGuard } from "@/components/shared/RoleGuard";
import { useAuthStore } from "@/stores/auth.store";

export function PharmacyShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const t = useTranslations("pharmacyPortal.shell");

  const navGroups: SidebarNavGroup[] = useMemo(
    () => [
      {
        title: t("groupOperations"),
        items: [
          { href: "/pharmacy/dashboard", label: t("overview"), icon: LayoutDashboard },
          { href: "/pharmacy/orders", label: t("incomingOrders"), icon: ShoppingBag },
          { href: "/pharmacy/prescriptions", label: t("prescriptions"), icon: FileCheck2 },
          { href: "/pharmacy/chats", label: t("customerChat"), icon: MessageSquare },
        ],
      },
      {
        title: t("groupInventory"),
        items: [
          { href: "/pharmacy/medicines", label: t("medicineCatalog"), icon: Pill },
          { href: "/pharmacy/inventory", label: t("inventoryBatches"), icon: Boxes },
          { href: "/pharmacy/inventory/low-stock", label: t("lowStock"), icon: AlertTriangle },
          { href: "/pharmacy/inventory/expiring", label: t("expiringSoon"), icon: ClockAlert },
        ],
      },
      {
        title: t("groupStore"),
        items: [
          { href: "/pharmacy/offers", label: t("offers"), icon: BadgePercent },
          { href: "/pharmacy/reviews", label: t("reviews"), icon: Star },
          { href: "/pharmacy/reports", label: t("salesReports"), icon: BarChart3 },
          { href: "/pharmacy/staff", label: t("staffPermissions"), icon: Users },
          { href: "/pharmacy/profile", label: t("pharmacyProfile"), icon: Store },
        ],
      },
    ],
    [t]
  );

  return (
    <RoleGuard>
      <div className="flex min-h-screen bg-slate-50">
        <DashboardSidebar
          portalName={t("portalName")}
          portalBadge={t("portalBadge")}
          groups={navGroups}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <div className="flex flex-1 flex-col min-w-0">
          <DashboardHeader
            title={t("headerTitle")}
            subtitle={t("headerSubtitle", { name: user?.name ?? t("pharmacistFallback") })}
            onOpenMobileMenu={() => setMobileOpen(true)}
            notificationHref="/pharmacy/orders"
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
}
