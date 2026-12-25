"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ChevronDown,
  FileText,
  Heart,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Shield,
  Store,
  Truck,
  User as UserIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { authApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { ROLE_DEFAULT_HOME } from "@/features/auth/domain/auth-policy";
import type { UserRole } from "@/types";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NotificationMenu } from "./NotificationMenu";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/utils/cn";

export function AppHeader() {
  const t = useTranslations("nav");
  const tRoles = useTranslations("roles");
  const tCommon = useTranslations("common");
  const tHeader = useTranslations("header");
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState("");

  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);
  const cartItems = useCartStore((s) => s.items);
  const itemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const navLinks = [
    { href: "/home", label: t("home") },
    { href: "/medicines", label: t("medicines") },
    { href: "/categories", label: t("categories") },
    { href: "/pharmacies", label: t("pharmacies") },
    { href: "/prescriptions", label: t("prescriptions") },
    { href: "/orders", label: t("orders") },
  ];

  const handleDemoSwitch = async (role: UserRole, targetPath: string) => {
    const { user: switched } = await authApi.loginAsDemoRole(role);
    setUser(switched);
    toast.success(tHeader("switchedDemo", { name: switched.name }));
    router.push(targetPath);
  };

  const handleLogout = async () => {
    await authApi.logout();
    clearSession();
    toast.success(tHeader("signedOutSafely"));
    router.push("/login");
  };

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = headerSearch.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#d8d2c3] bg-[#efece4]/95 backdrop-blur-md">
      {isMockApiMode() ? (
        <div className="bg-[#2d5ea8] px-4 py-1.5 text-center text-xs font-semibold text-white">
          {tCommon("mockModeBanner")}
        </div>
      ) : (
        <div className="bg-[#13294e] px-4 py-1.5 text-xs text-[#efece4]">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-0 sm:px-2 lg:px-4">
            <span className="inline-flex items-center gap-2 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ffb000]" />
              {tCommon("brandTagline")}
            </span>
            <div className="hidden items-center gap-4 text-[11px] text-[#d5deed] sm:flex">
              <Link href="/prescriptions" className="hover:text-[#ffb000] transition-colors">
                {tHeader("pharmacistReview247")}
              </Link>
              <span className="opacity-40">•</span>
              <Link href="/pharmacies" className="hover:text-[#ffb000] transition-colors">
                {tHeader("mohLicensedPharmacies")}
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between gap-4">
          <div className="flex items-center gap-6 lg:gap-8">
            <BrandLogo href="/home" />

            <nav className="hidden items-center gap-1 xl:flex" aria-label={tHeader("mainNavAria")}>
              {navLinks.map((link) => {
                const active =
                  pathname === link.href ||
                  (link.href !== "/home" && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#2d5ea8]/10 font-bold text-[#2d5ea8]"
                        : "text-slate-700 hover:bg-[#efece4]/70 hover:text-slate-900"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <form
            onSubmit={handleHeaderSearch}
            className="hidden max-w-md flex-1 items-center lg:flex"
          >
            <div className="relative w-full" suppressHydrationWarning>
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder={tCommon("searchPlaceholder")}
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                autoComplete="off"
                className="h-10 w-full rounded-full border border-[#d8d2c3] bg-white ps-10 pe-4 text-xs font-medium text-slate-900 placeholder:text-slate-400 shadow-2xs transition-colors focus:border-[#2d5ea8] focus:outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/search"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d8d2c3] bg-white text-slate-800 transition-all hover:border-[#2d5ea8] hover:bg-[#2d5ea8] hover:text-white lg:hidden"
              aria-label={tHeader("searchAria")}
            >
              <Search className="h-4 w-4" />
            </Link>

            <Link
              href="/cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#d8d2c3] bg-white text-slate-900 transition-all hover:border-[#2d5ea8] hover:bg-[#2d5ea8] hover:text-white"
              aria-label={t("cart")}
            >
              <ShoppingBag className="h-4 w-4" />
              {itemsCount > 0 && (
                <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ffb000] px-1 text-[10px] font-bold text-[#111827] shadow-xs">
                  {itemsCount}
                </span>
              )}
            </Link>

            <div className="hidden sm:block">
              <NotificationMenu />
            </div>

            <LanguageSwitcher className="hidden md:inline-flex h-10 px-3.5" />

            {isMockApiMode() && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="hidden xl:inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#d8d2c3] bg-[#efece4] px-3.5 text-xs font-bold text-slate-900 transition-colors hover:border-[#2d5ea8] hover:text-[#2d5ea8] cursor-pointer"
                  >
                    {t("switchRole")}
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>{tHeader("roleDashboards")}</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => handleDemoSwitch("customer", "/home")}>
                    <UserIcon className="h-4 w-4 text-[#2d5ea8]" />
                    {tRoles("customer")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleDemoSwitch("pharmacy_owner", "/pharmacy/dashboard")}
                  >
                    <Store className="h-4 w-4 text-[#2d5ea8]" />
                    {tRoles("pharmacy")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleDemoSwitch("admin", "/admin/dashboard")}
                  >
                    <Shield className="h-4 w-4 text-[#2d5ea8]" />
                    {tRoles("admin")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleDemoSwitch("delivery", "/delivery/dashboard")}
                  >
                    <Truck className="h-4 w-4 text-[#2d5ea8]" />
                    {tRoles("delivery")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-10 items-center gap-2 rounded-full border border-[#d8d2c3] bg-[#efece4] px-3.5 text-xs font-bold text-slate-900 transition-all hover:border-[#2d5ea8] hover:bg-[#2d5ea8] hover:text-white cursor-pointer"
                  >
                    <UserIcon className="h-4 w-4" />
                    <span className="hidden sm:inline max-w-[110px] truncate">
                      {user.name.split(" ")[0]}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    {user.name} ({user.role.replace("_", " ")})
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {user.role !== "customer" && (
                    <DropdownMenuItem asChild>
                      <Link href={ROLE_DEFAULT_HOME[user.role]}>
                        <Store className="h-4 w-4" />
                        {tHeader("openRoleDashboard")}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link href="/profile">
                      <UserIcon className="h-4 w-4" />
                      {t("profile")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/orders">
                      <Package className="h-4 w-4" />
                      {t("orders")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/prescriptions">
                      <FileText className="h-4 w-4" />
                      {t("prescriptions")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/favorites">
                      <Heart className="h-4 w-4" />
                      {t("favorites")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/chats">
                      <MessageSquare className="h-4 w-4" />
                      {t("chats")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/settings">
                      <Settings className="h-4 w-4" />
                      {t("settings")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-rose-600 focus:text-rose-700"
                  >
                    <LogOut className="h-4 w-4" />
                    {t("logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild size="sm">
                <Link href="/login">{t("login")}</Link>
              </Button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black lg:hidden cursor-pointer"
              aria-label={tHeader("toggleMenuAria")}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="mb-4 space-y-3 rounded-3xl border border-[#e2ddd0] bg-white p-4 shadow-xl lg:hidden">
            <form onSubmit={handleHeaderSearch} className="relative" suppressHydrationWarning>
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder={tCommon("searchPlaceholder")}
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                autoComplete="off"
                className="h-10 w-full rounded-full border border-[#d8d2c3] bg-[#efece4]/60 ps-10 pe-4 text-xs font-medium text-slate-900 placeholder:text-slate-500 focus:border-[#2d5ea8] focus:bg-white focus:outline-none"
              />
            </form>
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-2xl px-3.5 py-2.5 text-sm font-semibold",
                    pathname.startsWith(link.href)
                      ? "bg-[#2d5ea8]/10 text-[#2d5ea8]"
                      : "bg-[#efece4] text-slate-800"
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <LanguageSwitcher />
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setMobileOpen(false);
                    handleDemoSwitch("pharmacy_owner", "/pharmacy/dashboard");
                  }}
                >
                  {tRoles("pharmacyShort")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setMobileOpen(false);
                    handleDemoSwitch("admin", "/admin/dashboard");
                  }}
                >
                  {tRoles("adminShort")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setMobileOpen(false);
                    handleDemoSwitch("delivery", "/delivery/dashboard");
                  }}
                >
                  {tRoles("deliveryShort")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
