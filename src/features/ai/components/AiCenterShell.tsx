"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Activity,
  BookOpen,
  Bot,
  FileSearch,
  History,
  LayoutDashboard,
  Mic,
  Settings,
  Shield,
  Sparkles,
  Store,
} from "lucide-react";
import { AppHeader } from "@/components/shared/AppHeader";
import { AppFooter } from "@/components/shared/AppFooter";
import { useAuthStore } from "@/stores/auth.store";
import { cn } from "@/utils/cn";

export function AiCenterShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useTranslations("aiCenter");
  const user = useAuthStore((s) => s.user);
  const role = user?.role ?? "customer";
  const isAdmin = role === "admin";
  const isPharmacy = role === "pharmacy_owner" || role === "pharmacy_staff";

  const navItems = [
    { href: "/ai", label: t("nav.hub"), icon: Sparkles, show: true },
    { href: "/ai/chat", label: t("nav.chat"), icon: Bot, show: true },
    {
      href: "/ai/customer",
      label: t("nav.customer"),
      icon: LayoutDashboard,
      show: role === "customer" || isAdmin,
    },
    {
      href: "/ai/pharmacy",
      label: t("nav.pharmacy"),
      icon: Store,
      show: isPharmacy || isAdmin,
    },
    { href: "/ai/admin", label: t("nav.admin"), icon: Shield, show: isAdmin },
    {
      href: "/ai/prescriptions",
      label: t("nav.prescriptions"),
      icon: FileSearch,
      show: true,
    },
    { href: "/ai/voice", label: t("nav.voice"), icon: Mic, show: true },
    {
      href: "/ai/analytics",
      label: t("nav.analytics"),
      icon: Activity,
      show: isPharmacy || isAdmin,
    },
    {
      href: "/ai/knowledge",
      label: t("nav.knowledge"),
      icon: BookOpen,
      show: true,
    },
    { href: "/ai/history", label: t("nav.history"), icon: History, show: true },
    { href: "/ai/usage", label: t("nav.usage"), icon: Activity, show: true },
    {
      href: "/ai/settings",
      label: t("nav.settings"),
      icon: Settings,
      show: isAdmin,
    },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f6f1]">
      <AppHeader />

      <div className="border-b border-[#e2ddd0] bg-[#13294e] text-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#ffb000]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t("badge")}</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-bold text-white">{title}</h1>
              {description ? (
                <p className="mt-1 text-sm text-slate-200">{description}</p>
              ) : null}
            </div>
            <Link
              href="/home"
              className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              {t("backToPharmez")}
            </Link>
          </div>

          <nav
            aria-label="AI Center navigation"
            className="mt-5 flex flex-wrap gap-2"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                    active
                      ? "bg-[#ffb000] text-[#0f172a] shadow-sm"
                      : "border border-white/15 bg-white/10 text-white hover:bg-white/20",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6">
        {children}
      </main>

      <AppFooter />
    </div>
  );
}
