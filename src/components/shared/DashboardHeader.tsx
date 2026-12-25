"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LogOut, Menu } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth.store";
import { authApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NotificationMenu } from "./NotificationMenu";
import { Button } from "@/components/ui/button";

export function DashboardHeader({
  title,
  subtitle,
  onOpenMobileMenu,
  notificationHref = "/notifications",
}: {
  title: string;
  subtitle?: string;
  onOpenMobileMenu: () => void;
  notificationHref?: string;
}) {
  const router = useRouter();
  const t = useTranslations("dashboard");
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);

  const handleLogout = async () => {
    await authApi.logout();
    clearSession();
    toast.success(t("signedOut"));
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#e2ddd0] bg-white/95 backdrop-blur-md">
      {isMockApiMode() && (
        <div className="bg-[#13294e] px-4 py-1 text-center text-[11px] font-medium text-[#efece4]">
          {t("demoBanner")}
        </div>
      )}
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d8d2c3] text-slate-700 lg:hidden cursor-pointer"
            aria-label={t("openMenuAria")}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
            {subtitle && (
              <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <LanguageSwitcher />
          <NotificationMenu viewAllHref={notificationHref} />
          <div className="hidden items-center gap-2 rounded-full border border-[#d8d2c3] bg-[#efece4] px-3.5 py-1.5 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            <span className="text-xs font-bold text-slate-800">
              {user?.name ?? t("operatorFallback")}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            aria-label={t("signOutAria")}
          >
            <LogOut className="h-4 w-4 text-rose-600" />
          </Button>
        </div>
      </div>
    </header>
  );
}
