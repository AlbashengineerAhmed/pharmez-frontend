"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { notificationKeys } from "@/services/api/notificationKeys";

import { notificationsApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import { formatDateTime } from "@/utils/date";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function NotificationMenu({
  viewAllHref = "/notifications",
}: { viewAllHref?: string }) {
  const user = useAuthStore((s) => s.user);
  const { locale } = useAppLocale();
  const t = useTranslations("shared");
  const queryClient = useQueryClient();

  // Fetch notifications list (paginated, role‑aware)
  const { data: notifications = [] } = useQuery({
    queryKey: notificationKeys.list(user?.id ?? "", { page: 1, limit: 100 }),
    queryFn: () =>
      notificationsApi.listNotifications({ page: 1, limit: 100, role: user?.role }),
    enabled: Boolean(user) || isMockApiMode(),
  });

  // Fetch unread count from dedicated endpoint
  const { data: unreadCount = 0 } = useQuery({
    queryKey: notificationKeys.unreadCount(user?.id ?? ""),
    queryFn: () => notificationsApi.getUnreadCount(),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllAsRead(),
    onSuccess: () => {
      // Invalidate both list and count queries to refetch fresh state
      queryClient.invalidateQueries({ queryKey: notificationKeys.user(user?.id ?? "") });
    },
  });

  const markOneMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.user(user?.id ?? "") });
    },
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-800 shadow-xs transition-colors hover:bg-[#2d5ea8] hover:text-white cursor-pointer"
          aria-label={t("notifications")}
        >
          <Bell className="h-4.5 w-4.5" />
          {unreadCount > 0 && (
            <span className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ffb000] px-1 text-[10px] font-bold text-[#111827] shadow-xs">
              {unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-2">
        <div className="flex items-center justify-between px-2 py-1.5">
          <DropdownMenuLabel className="p-0">{t("notifications")}</DropdownMenuLabel>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllMutation.mutate()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2d5ea8] hover:underline cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {t("markAllRead")}
            </button>
          )}
        </div>
        <DropdownMenuSeparator />
        {notifications.slice(0, 4).map((item) => (
          <DropdownMenuItem
            key={item.id}
            asChild
            className="flex-col items-start gap-1 py-2.5"
          >
            <Link
              href={item.href ?? viewAllHref}
              onClick={() => {
                if (!item.isRead) markOneMutation.mutate(item.id);
              }}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">
                  {locale === "ar" ? item.titleAr : item.title}
                </span>
                {!item.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-[#2d5ea8]" />}
              </div>
              <p className="line-clamp-2 text-xs text-slate-500">
                {locale === "ar" ? item.bodyAr : item.body}
              </p>
              <span className="text-[10px] text-slate-400">
                {formatDateTime(item.createdAt, locale)}
              </span>
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="justify-center font-semibold text-[#2d5ea8]">
          <Link href={viewAllHref}>{t("viewAllNotifications")}</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
