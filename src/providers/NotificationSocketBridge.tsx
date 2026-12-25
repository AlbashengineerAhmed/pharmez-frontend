"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "./LocaleContext";
import { mapNotification } from "@/services/api/mappers";
import { notificationKeys } from "@/services/api/notificationKeys";
import {
  disconnectNotificationSocket,
  getNotificationSocket,
} from "@/services/socket-client";
import type { NotificationItem } from "@/types";

// ─── Cache-shape helpers ─────────────────────────────────────────────────────
//
// The notification system stores query data in four distinct shapes depending on
// how it is used (plain list, paginated REST response, infinite list of arrays,
// infinite list of paginated REST responses).
//
// 1. Flat array:              NotificationItem[]
// 2. Paginated REST response: { items: NotificationItem[], total: number, page: number }
// 3. Infinite (flat pages):   { pages: NotificationItem[][], pageParams: unknown[] }
// 4. Infinite (REST pages):   { pages: { items: NotificationItem[], total: number, page: number }[], pageParams: unknown[] }
//
// Every handler resolves the shape and updates only the notification items,
// leaving all pagination metadata untouched.
// ─────────────────────────────────────────────────────────────────────────────

type PaginatedShape = { items: NotificationItem[]; total: number; page: number };
type InfiniteShape = { pages: Array<NotificationItem[] | PaginatedShape>; pageParams?: unknown[] };

/** Apply `transform` to each NotificationItem in any of the four supported shapes. */
function applyToAllItems(
  old: unknown,
  transform: (item: NotificationItem) => NotificationItem,
): unknown {
  if (!old) return old;

  // Shape 1: flat array
  if (Array.isArray(old)) {
    return (old as NotificationItem[]).map(transform);
  }

  // Shape 2: paginated REST response  { items, total, page }
  if (
    typeof old === "object" &&
    old !== null &&
    "items" in old &&
    Array.isArray((old as PaginatedShape).items) &&
    !("pages" in old)
  ) {
    const p = old as PaginatedShape;
    return { ...p, items: p.items.map(transform) };
  }

  // Shapes 3 & 4: infinite query  { pages: [...], pageParams: [...] }
  if (
    typeof old === "object" &&
    old !== null &&
    "pages" in old &&
    Array.isArray((old as InfiniteShape).pages)
  ) {
    const inf = old as InfiniteShape;
    const newPages = inf.pages.map((page) => {
      // Shape 3: each page is a flat array
      if (Array.isArray(page)) {
        return page.map(transform);
      }
      // Shape 4: each page is a paginated REST response
      if (
        typeof page === "object" &&
        page !== null &&
        "items" in page &&
        Array.isArray((page as PaginatedShape).items)
      ) {
        const p = page as PaginatedShape;
        return { ...p, items: p.items.map(transform) };
      }
      return page;
    });
    return { ...inf, pages: newPages };
  }

  // Unknown shape – leave unchanged
  return old;
}

/** Prepend a new item to the items array in any of the four supported shapes. */
function prependItem(old: unknown, incoming: NotificationItem): { result: unknown; inserted: boolean } {
  if (!old) return { result: [incoming], inserted: true };

  // Shape 1: flat array
  if (Array.isArray(old)) {
    if (old.some((item: NotificationItem) => item.id === incoming.id)) {
      return { result: old, inserted: false };
    }
    return { result: [incoming, ...old], inserted: true };
  }

  // Shape 2: paginated REST response
  if (
    typeof old === "object" &&
    old !== null &&
    "items" in old &&
    Array.isArray((old as PaginatedShape).items) &&
    !("pages" in old)
  ) {
    const p = old as PaginatedShape;
    if (p.items.some((item) => item.id === incoming.id)) {
      return { result: old, inserted: false };
    }
    return {
      result: { ...p, items: [incoming, ...p.items], total: p.total + 1 },
      inserted: true,
    };
  }

  // Shapes 3 & 4: infinite query
  if (
    typeof old === "object" &&
    old !== null &&
    "pages" in old &&
    Array.isArray((old as InfiniteShape).pages)
  ) {
    const inf = old as InfiniteShape;
    const firstPage = inf.pages[0];

    // Check for duplicate across first page
    const isDuplicate = Array.isArray(firstPage)
      ? firstPage.some((item: NotificationItem) => item.id === incoming.id)
      : typeof firstPage === "object" &&
      firstPage !== null &&
      "items" in firstPage &&
      (firstPage as PaginatedShape).items.some((item) => item.id === incoming.id);

    if (isDuplicate) return { result: old, inserted: false };

    const newFirstPage = Array.isArray(firstPage)
      ? [incoming, ...(firstPage as NotificationItem[])]
      : typeof firstPage === "object" &&
        firstPage !== null &&
        "items" in firstPage
        ? {
          ...(firstPage as PaginatedShape),
          items: [incoming, ...(firstPage as PaginatedShape).items],
          total: (firstPage as PaginatedShape).total + 1,
        }
        : firstPage;

    return {
      result: { ...inf, pages: [newFirstPage, ...inf.pages.slice(1)] },
      inserted: true,
    };
  }

  return { result: old, inserted: false };
}

// ─────────────────────────────────────────────────────────────────────────────

export function NotificationSocketBridge() {
  const user = useAuthStore((s) => s.user);
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const hasConnectedOnceRef = useRef(false);
  const localeRef = useRef(locale);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    const userId = user?.id;
    if (!userId) {
      hasConnectedOnceRef.current = false;
      disconnectNotificationSocket();
      queryClient.removeQueries({ queryKey: notificationKeys.all });
      return;
    }

    const socket = getNotificationSocket();
    if (!socket) return;

    // Canonical query keys derived from the notificationKeys factory
    const userQueryKey = notificationKeys.user(userId);
    const unreadCountKey = notificationKeys.unreadCount(userId);

    // ── connect ──────────────────────────────────────────────────────────────
    const handleConnect = () => {
      if (hasConnectedOnceRef.current) {
        // Invalidate all user-scoped notification queries on reconnect
        queryClient.invalidateQueries({ queryKey: userQueryKey });
      }
      hasConnectedOnceRef.current = true;
    };

    // ── notification_created ─────────────────────────────────────────────────
    // Prepends the new notification to every cached query variant under
    // userQueryKey, deduplicating by id. Supports all four cache shapes.
    const handleNotificationCreated = (raw: unknown) => {
      const incoming = mapNotification(raw);
      if (!incoming.id) return;

      let inserted = false;

      queryClient.setQueriesData(
        { queryKey: userQueryKey },
        (old: unknown) => {
          const { result, inserted: didInsert } = prependItem(old, incoming);
          if (didInsert) inserted = true;
          return result;
        },
      );

      if (inserted) {
        if (!incoming.isRead) {
          queryClient.setQueryData<number>(unreadCountKey, (old = 0) => old + 1);
          queryClient.invalidateQueries({ queryKey: unreadCountKey });
        }
        const isAr = localeRef.current === "ar";
        toast.info(isAr ? incoming.titleAr : incoming.title, {
          description: isAr ? incoming.bodyAr : incoming.body,
        });
      }
    };

    // ── notification_read ────────────────────────────────────────────────────
    // Marks a single notification as read in every cached query variant.
    // Supports all four cache shapes. Then invalidates the unread-count query so
    // TanStack Query refetches the authoritative value from the server.
    const handleNotificationRead = (payload: unknown) => {
      const { notificationId, isRead, readAt } = (payload as any) || {};
      if (!notificationId) return;

      queryClient.setQueriesData(
        { queryKey: userQueryKey },
        (old: unknown) =>
          applyToAllItems(old, (item) =>
            item.id === notificationId
              ? { ...item, isRead, readAt: new Date(readAt) }
              : item,
          ),
      );

      // Always invalidate — the server provides the authoritative unread count
      queryClient.invalidateQueries({ queryKey: unreadCountKey });
    };

    // ── notification_read_all ────────────────────────────────────────────────
    // Marks the backend-supplied IDs as read in every cached query variant.
    // Supports all four cache shapes. Never derives the unread count from cached
    // data — always invalidates to refetch from the server.
    const handleNotificationReadAll = (payload: unknown) => {
      const { ids, readAt } = (payload as any) || {};

      if (Array.isArray(ids) && ids.length > 0) {
        const idSet = new Set<string>(ids);

        queryClient.setQueriesData(
          { queryKey: userQueryKey },
          (old: unknown) =>
            applyToAllItems(old, (item) =>
              idSet.has(item.id)
                ? { ...item, isRead: true, readAt: new Date(readAt) }
                : item,
            ),
        );
      }

      // Always invalidate — the server is the authoritative source
      queryClient.invalidateQueries({ queryKey: unreadCountKey });
    };

    if (socket.connected) {
      handleConnect();
    }

    socket.on("connect", handleConnect);
    socket.on("notification_created", handleNotificationCreated);
    socket.on("notification_read", handleNotificationRead);
    socket.on("notification_read_all", handleNotificationReadAll);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("notification_created", handleNotificationCreated);
      socket.off("notification_read", handleNotificationRead);
      socket.off("notification_read_all", handleNotificationReadAll);
    };
  }, [user?.id, queryClient]);

  return null;
}
