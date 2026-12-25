"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useAppLocale } from "@/providers/LocaleContext";
import { cn } from "@/utils/cn";

export interface SidebarNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
}

export interface SidebarNavGroup {
  title: string;
  items: SidebarNavItem[];
}

export function DashboardSidebar({
  portalName,
  portalBadge,
  groups,
  mobileOpen,
  onCloseMobile,
}: {
  portalName: string;
  portalBadge: string;
  groups: SidebarNavGroup[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const { dir } = useAppLocale();
  const t = useTranslations("dashboard");

  const content = (
    <div className="flex h-full flex-col justify-between bg-[#13294e] p-4 text-[#efece4]">
      <div className="space-y-6 overflow-y-auto pe-1">
        <div className="flex items-center justify-between px-2 pt-1">
          <BrandLogo href="/home" inverted />
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-full p-1.5 text-[#d5deed] hover:bg-white/10 lg:hidden cursor-pointer"
            aria-label={t("closeSidebarAria")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-2xl border border-white/15 bg-[#2d5ea8]/40 px-3.5 py-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#ffb000]">
            {portalBadge}
          </p>
          <p className="text-sm font-bold text-white">{portalName}</p>
        </div>

        <nav className="space-y-5">
          {groups.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#9db3d8]">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href.split("/").length > 2 &&
                    pathname.startsWith(`${item.href}/`) &&
                    !groups
                      .flatMap((g) => g.items)
                      .some((other) => other.href !== item.href && pathname === other.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#ffb000] text-[#111827] font-bold shadow-xs"
                        : "text-[#d5deed] hover:bg-[#2d5ea8]/45 hover:text-white"
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold",
                          active
                            ? "bg-[#13294e] text-white"
                            : "bg-[#2d5ea8] text-white"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-white/15 pt-3">
        <Link
          href="/home"
          className="flex items-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-semibold text-[#d5deed] transition-colors hover:bg-white/10 hover:text-[#ffb000]"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("backToStorefront")}
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-72 shrink-0 lg:block">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
          />
          {/* Slide from left in LTR, from right in RTL */}
          <aside
            className={cn(
              "relative z-10 w-72 max-w-[85vw]",
              dir === "rtl" ? "ms-auto" : ""
            )}
          >
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
