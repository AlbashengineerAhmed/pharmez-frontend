"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Activity,
  BadgePercent,
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  MessageSquare,
  MessageSquareWarning,
  Pill,
  Settings,
  Shield,
  ShoppingBag,
  Star,
  Tags,
  Ticket,
  Truck,
  Users,
} from "lucide-react";
import {
  DashboardSidebar,
  type SidebarNavGroup,
} from "@/components/shared/DashboardSidebar";
import { DashboardHeader } from "@/components/shared/DashboardHeader";
import { RoleGuard } from "@/components/shared/RoleGuard";
import { useAuthStore } from "@/stores/auth.store";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const t = useTranslations("adminPortal.shell");

  const navGroups: SidebarNavGroup[] = useMemo(
    () => [
      {
        title: t("groupOverview"),
        items: [
          { href: "/admin/dashboard", label: t("dashboard"), icon: LayoutDashboard },
          { href: "/admin/reports", label: t("reportsExports"), icon: BarChart3 },
          { href: "/admin/audit-logs", label: t("auditLogs"), icon: Activity },
        ],
      },
      {
        title: t("groupEcosystem"),
        items: [
          { href: "/admin/users", label: t("users"), icon: Users },
          { href: "/admin/pharmacies", label: t("pharmacies"), icon: Building2 },
          { href: "/admin/pharmacy-requests", label: t("pharmacyRequests"), icon: ClipboardCheck },
          { href: "/admin/delivery-agents", label: t("deliveryAgents"), icon: Truck },
        ],
      },
      {
        title: t("groupCatalog"),
        items: [
          { href: "/admin/medicines", label: t("medicines"), icon: Pill },
          { href: "/admin/categories", label: t("categories"), icon: Tags },
          { href: "/admin/brands", label: t("brands"), icon: Tags },
          { href: "/admin/tests", label: t("medicalTests"), icon: FlaskConical },
        ],
      },
      {
        title: t("groupCommerce"),
        items: [
          { href: "/admin/orders", label: t("orders"), icon: ShoppingBag },
          { href: "/admin/payments", label: t("paymentsRefunds"), icon: CreditCard },
          { href: "/admin/coupons", label: t("coupons"), icon: Ticket },
          { href: "/admin/offers", label: t("offersBanners"), icon: BadgePercent },
          { href: "/admin/prescriptions", label: t("prescriptions"), icon: FileCheck2 },
        ],
      },
      {
        title: t("groupModeration"),
        items: [
          { href: "/admin/reviews", label: t("reviews"), icon: Star },
          { href: "/admin/complaints", label: t("complaints"), icon: MessageSquareWarning },
          { href: "/admin/tickets", label: t("supportTickets"), icon: LifeBuoy },
          { href: "/admin/chats", label: t("chatsModeration"), icon: MessageSquare },
          { href: "/admin/notifications", label: t("broadcasts"), icon: Bell },
        ],
      },
      {
        title: t("groupAccess"),
        items: [
          { href: "/admin/roles", label: t("roles"), icon: Shield },
          { href: "/admin/privileges", label: t("privileges"), icon: KeyRound },
          { href: "/admin/settings", label: t("settingsAreas"), icon: Settings },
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
            subtitle={t("headerSubtitle", { name: user?.name ?? t("adminFallback") })}
            onOpenMobileMenu={() => setMobileOpen(true)}
            notificationHref="/admin/notifications"
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </RoleGuard>
  );
}
