"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { notificationsApi } from "@/services/api";
import { notificationKeys } from "@/services/api/notificationKeys";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import { formatDateTime } from "@/utils/date";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { cn } from "@/utils/cn";

export function NotificationsView() {
  const t = useTranslations("account");
  const user = useAuthStore((s) => s.user);
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: notificationKeys.list(user?.id ?? "", { page: 1, limit: 100 }),
    queryFn: () =>
      notificationsApi.listNotifications({ page: 1, limit: 100, role: user?.role }),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const markAll = useMutation({
    mutationFn: () => notificationsApi.markAllAsRead(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.user(user?.id ?? "") }),
  });

  const markOne = useMutation({
    mutationFn: (id: string) => notificationsApi.markAsRead(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.user(user?.id ?? "") }),
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("notificationsTitle")}
        subtitle={t("notificationsSubtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("notificationsTitle") },
        ]}
      />

      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={() => markAll.mutate()}
          disabled={markAll.isPending}
        >
          <CheckCheck className="h-4 w-4" />
          {t("markAllRead")}
        </Button>
      </div>

      {isLoading ? (
        <LoadingSkeleton variant="table" count={4} />
      ) : notifications.length === 0 ? (
        <EmptyState title={t("allCaughtUp")} description={t("noNotifications")} />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                if (!item.isRead) markOne.mutate(item.id);
              }}
              className={cn(
                "flex items-start justify-between gap-4 rounded-3xl border p-5 transition-colors cursor-pointer",
                item.isRead
                  ? "border-[#e2ddd0] bg-white"
                  : "border-[#2d5ea8]/40 bg-[#eaf0fa]"
              )}
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#2d5ea8]/12 text-[#2d5ea8]">
                  <Bell className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900">
                    {locale === "ar" ? item.titleAr : item.title}
                  </p>
                  <p className="text-xs text-slate-600">
                    {locale === "ar" ? item.bodyAr : item.body}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {formatDateTime(item.createdAt, locale)}
                  </p>
                </div>
              </div>
              {item.href && (
                <Button asChild size="sm" variant="outline">
                  <Link href={item.href}>{t("open")}</Link>
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
