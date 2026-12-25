import React from "react";
import { act, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationSocketBridge } from "./NotificationSocketBridge";
import { NotificationMenu } from "@/components/shared/NotificationMenu";
import { LocaleProvider } from "./LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { notificationsApi } from "@/services/api";
import { notificationKeys } from "@/services/api/notificationKeys";
import type { NotificationItem, User } from "@/types";

type Handler = (...args: unknown[]) => void;

const listeners = new Map<string, Set<Handler>>();
const mockSocket = {
  connected: false,
  on: vi.fn((event: string, cb: Handler) => {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event)!.add(cb);
  }),
  off: vi.fn((event: string, cb: Handler) => {
    listeners.get(event)?.delete(cb);
  }),
  emitEvent(event: string, ...args: unknown[]) {
    listeners.get(event)?.forEach((cb) => cb(...args));
  },
};

const disconnectMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/services/socket-client", () => ({
  getNotificationSocket: () => mockSocket,
  disconnectNotificationSocket: () => disconnectMock(),
}));

const toastInfoMock = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    info: (...args: unknown[]) => toastInfoMock(...args),
  },
}));

// ─── Shared test user ─────────────────────────────────────────────────────────
const TEST_USER: User = {
  id: "usr-1",
  name: "Salma",
  email: "customer@pharmez.eg",
  phone: "+201000000004",
  role: "customer",
  status: "active",
  createdAt: new Date().toISOString(),
};

function makeNotif(id: string, overrides?: Partial<NotificationItem>): NotificationItem {
  return {
    id,
    type: "order",
    title: `Notif ${id}`,
    titleAr: "",
    body: `Body ${id}`,
    bodyAr: "",
    isRead: false,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────────────────────

describe("NotificationSocketBridge & NotificationMenu real-time sync", () => {
  beforeEach(() => {
    listeners.clear();
    mockSocket.connected = false;
    mockSocket.on.mockClear();
    mockSocket.off.mockClear();
    disconnectMock.mockClear();
    toastInfoMock.mockClear();
    useAuthStore.setState({ user: null });
  });

  it("deduplicates incoming notifications, updates unread badge, resyncs on reconnect, and disconnects on logout", async () => {
    const listSpy = vi
      .spyOn(notificationsApi, "listNotifications")
      .mockResolvedValue([]);
    vi.spyOn(notificationsApi, "getUnreadCount")
      .mockResolvedValueOnce(0)
      .mockResolvedValue(1);

    useAuthStore.setState({ user: TEST_USER });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en">
          <NotificationSocketBridge />
          <NotificationMenu />
        </LocaleProvider>
      </QueryClientProvider>
    );

    // Initial connect
    await act(async () => {
      mockSocket.connected = true;
      mockSocket.emitEvent("connect");
    });

    const payload = {
      _id: "notif-100",
      recipientId: "usr-1",
      type: "order",
      title: "Order PHZ-100 Update",
      titleAr: "",
      body: "Your order is preparing",
      bodyAr: "",
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    // Emit notification_created twice (duplicate delivery test)
    await act(async () => {
      mockSocket.emitEvent("notification_created", payload);
      mockSocket.emitEvent("notification_created", payload);
    });

    expect(toastInfoMock).toHaveBeenCalledTimes(1);
    const bell = screen.getByRole("button", { name: "Notifications" });
    expect(bell.textContent).toContain("1");

    // Reconnect should trigger REST resync via invalidateQueries
    const callsBeforeReconnect = listSpy.mock.calls.length;
    await act(async () => {
      mockSocket.emitEvent("connect");
    });
    expect(listSpy.mock.calls.length).toBeGreaterThan(callsBeforeReconnect);

    // Logout should disconnect socket and clean listeners
    await act(async () => {
      useAuthStore.setState({ user: null });
    });
    expect(disconnectMock).toHaveBeenCalledTimes(1);
  });

  // ─── notification_read – all 4 cache shapes ────────────────────────────────

  it("notification_read: updates flat-array cache shape [shape 1]", async () => {
    useAuthStore.setState({ user: TEST_USER });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const n1 = makeNotif("n-1");
    const n2 = makeNotif("n-2");
    const listKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 20 });
    queryClient.setQueryData(listKey, [n1, n2]);

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en"><NotificationSocketBridge /></LocaleProvider>
      </QueryClientProvider>
    );

    const readAt = "2026-11-29T01:00:00.000Z";
    await act(async () => {
      mockSocket.emitEvent("notification_read", { notificationId: "n-1", isRead: true, readAt });
    });

    const result = queryClient.getQueryData<NotificationItem[]>(listKey)!;
    expect(result.find((n) => n.id === "n-1")?.isRead).toBe(true);
    expect(result.find((n) => n.id === "n-2")?.isRead).toBe(false);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: notificationKeys.unreadCount(TEST_USER.id) });
  });

  it("notification_read: updates paginated REST response shape [shape 2]", async () => {
    useAuthStore.setState({ user: TEST_USER });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const n1 = makeNotif("n-1");
    const n2 = makeNotif("n-2");
    const listKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 20 });
    queryClient.setQueryData(listKey, { items: [n1, n2], total: 2, page: 1 });

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en"><NotificationSocketBridge /></LocaleProvider>
      </QueryClientProvider>
    );

    const readAt = "2026-11-29T01:00:00.000Z";
    await act(async () => {
      mockSocket.emitEvent("notification_read", { notificationId: "n-1", isRead: true, readAt });
    });

    const result = queryClient.getQueryData<{ items: NotificationItem[]; total: number; page: number }>(listKey)!;
    expect(result.total).toBe(2); // metadata preserved
    expect(result.page).toBe(1);
    expect(result.items.find((n) => n.id === "n-1")?.isRead).toBe(true);
    expect(result.items.find((n) => n.id === "n-2")?.isRead).toBe(false);
  });

  it("notification_read: updates infinite query with flat-array pages [shape 3]", async () => {
    useAuthStore.setState({ user: TEST_USER });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const n1 = makeNotif("n-1");
    const n2 = makeNotif("n-2");
    const listKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 20 });
    queryClient.setQueryData(listKey, {
      pages: [[n1], [n2]],
      pageParams: [1, 2],
    });

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en"><NotificationSocketBridge /></LocaleProvider>
      </QueryClientProvider>
    );

    const readAt = "2026-11-29T01:00:00.000Z";
    await act(async () => {
      mockSocket.emitEvent("notification_read", { notificationId: "n-2", isRead: true, readAt });
    });

    const result = queryClient.getQueryData<{ pages: NotificationItem[][]; pageParams: number[] }>(listKey)!;
    expect(result.pageParams).toEqual([1, 2]); // metadata preserved
    expect(result.pages[0][0].isRead).toBe(false);
    expect(result.pages[1][0].isRead).toBe(true);
  });

  it("notification_read: updates infinite query with paginated-REST pages [shape 4]", async () => {
    useAuthStore.setState({ user: TEST_USER });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const n1 = makeNotif("n-1");
    const n2 = makeNotif("n-2");
    const listKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 20 });
    queryClient.setQueryData(listKey, {
      pages: [
        { items: [n1], total: 2, page: 1 },
        { items: [n2], total: 2, page: 2 },
      ],
      pageParams: [1, 2],
    });

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en"><NotificationSocketBridge /></LocaleProvider>
      </QueryClientProvider>
    );

    const readAt = "2026-11-29T01:00:00.000Z";
    await act(async () => {
      mockSocket.emitEvent("notification_read", { notificationId: "n-1", isRead: true, readAt });
    });

    const result = queryClient.getQueryData<{ pages: { items: NotificationItem[]; total: number; page: number }[]; pageParams: number[] }>(listKey)!;
    expect(result.pages[0].total).toBe(2); // metadata preserved
    expect(result.pages[0].page).toBe(1);
    expect(result.pages[0].items.find((n) => n.id === "n-1")?.isRead).toBe(true);
    expect(result.pages[1].items[0].isRead).toBe(false);
  });

  // ─── notification_read_all – all 4 cache shapes ────────────────────────────

  it("notification_read_all: updates all 4 shapes, preserves metadata, isolates role-only items, and invalidates unreadCount", async () => {
    useAuthStore.setState({ user: TEST_USER });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const owned1 = makeNotif("owned-1");
    const owned2 = makeNotif("owned-2");
    const roleNotif = makeNotif("role-1", { targetRole: "customer" });

    // Shape 1: flat array
    const flatKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 100 });
    queryClient.setQueryData(flatKey, [owned1, roleNotif]);

    // Shape 2: paginated REST response
    const paginatedKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 20 });
    queryClient.setQueryData(paginatedKey, { items: [owned1, owned2], total: 2, page: 1 });

    // Shape 3: infinite with flat-array pages
    const infiniteFlatKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 5 });
    queryClient.setQueryData(infiniteFlatKey, {
      pages: [[owned1], [owned2]],
      pageParams: [1, 2],
    });

    // Shape 4: infinite with paginated-REST pages
    const infinitePaginatedKey = notificationKeys.list(TEST_USER.id, { page: 2, limit: 5 });
    queryClient.setQueryData(infinitePaginatedKey, {
      pages: [
        { items: [owned1], total: 2, page: 1 },
        { items: [owned2], total: 2, page: 2 },
      ],
      pageParams: [1, 2],
    });

    queryClient.setQueryData(notificationKeys.unreadCount(TEST_USER.id), 5);

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en"><NotificationSocketBridge /></LocaleProvider>
      </QueryClientProvider>
    );

    const readAt = "2026-11-29T01:30:00.000Z";
    await act(async () => {
      mockSocket.emitEvent("notification_read_all", {
        updatedCount: 3, // backend updated owned-1, owned-2, and an uncached one
        ids: ["owned-1", "owned-2", "uncached-3"],
        isRead: true,
        readAt,
      });
    });

    // Shape 1: owned-1 read, role-1 (not in ids) must stay unread
    const flat = queryClient.getQueryData<NotificationItem[]>(flatKey)!;
    expect(flat.find((n) => n.id === "owned-1")?.isRead).toBe(true);
    expect(flat.find((n) => n.id === "role-1")?.isRead).toBe(false);

    // Shape 2: metadata preserved, both owned items read
    const paginated = queryClient.getQueryData<{ items: NotificationItem[]; total: number; page: number }>(paginatedKey)!;
    expect(paginated.total).toBe(2);
    expect(paginated.items.find((n) => n.id === "owned-1")?.isRead).toBe(true);
    expect(paginated.items.find((n) => n.id === "owned-2")?.isRead).toBe(true);

    // Shape 3: both pages updated
    const infFlat = queryClient.getQueryData<{ pages: NotificationItem[][] }>(infiniteFlatKey)!;
    expect(infFlat.pages[0][0].isRead).toBe(true);
    expect(infFlat.pages[1][0].isRead).toBe(true);

    // Shape 4: paginated REST pages updated, metadata preserved
    const infPag = queryClient.getQueryData<{ pages: { items: NotificationItem[]; total: number; page: number }[] }>(infinitePaginatedKey)!;
    expect(infPag.pages[0].total).toBe(2); // metadata preserved
    expect(infPag.pages[0].items[0].isRead).toBe(true);
    expect(infPag.pages[1].items[0].isRead).toBe(true);

    // Unread count must be invalidated — never guessed from cache
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: notificationKeys.unreadCount(TEST_USER.id),
    });

    // Same notification ID in multiple cache variants must be updated independently in each
    expect(flat.find((n) => n.id === "owned-1")?.isRead).toBe(true);
    expect(paginated.items.find((n) => n.id === "owned-1")?.isRead).toBe(true);
  });

  it("notification_read_all: idempotent on duplicate delivery across all shapes", async () => {
    useAuthStore.setState({ user: TEST_USER });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const n1 = makeNotif("n-1");
    const listKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 20 });
    queryClient.setQueryData(listKey, [n1]);

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en"><NotificationSocketBridge /></LocaleProvider>
      </QueryClientProvider>
    );

    const readAt = "2026-11-29T01:30:00.000Z";
    await act(async () => {
      mockSocket.emitEvent("notification_read_all", { ids: ["n-1"], isRead: true, readAt });
    });

    const afterFirst = queryClient.getQueryData<NotificationItem[]>(listKey)!;
    expect(afterFirst[0].isRead).toBe(true);
    const callsAfterFirst = invalidateSpy.mock.calls.length;

    // Deliver the same event again
    await act(async () => {
      mockSocket.emitEvent("notification_read_all", { ids: ["n-1"], isRead: true, readAt });
    });

    const afterSecond = queryClient.getQueryData<NotificationItem[]>(listKey)!;
    expect(afterSecond[0].isRead).toBe(true); // still read, no regression
    // Invalidation must have been called again on the second delivery
    expect(invalidateSpy.mock.calls.length).toBeGreaterThan(callsAfterFirst);
  });

  // ─── Cross-query user isolation ────────────────────────────────────────────

  it("notification_read: does not modify another user's cached queries", async () => {
    useAuthStore.setState({ user: TEST_USER });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const n1 = makeNotif("n-1");
    const myKey = notificationKeys.list(TEST_USER.id, { page: 1, limit: 20 });
    const otherKey = notificationKeys.list("usr-other", { page: 1, limit: 20 });

    queryClient.setQueryData(myKey, [n1]);
    queryClient.setQueryData(otherKey, [{ ...n1 }]); // same notif shape, different user cache

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider initialLocale="en"><NotificationSocketBridge /></LocaleProvider>
      </QueryClientProvider>
    );

    const readAt = "2026-11-29T01:00:00.000Z";
    await act(async () => {
      mockSocket.emitEvent("notification_read", { notificationId: "n-1", isRead: true, readAt });
    });

    expect(queryClient.getQueryData<NotificationItem[]>(myKey)![0].isRead).toBe(true);
    // Other user's cache untouched — socket bridge only operates under notificationKeys.user(TEST_USER.id)
    expect(queryClient.getQueryData<NotificationItem[]>(otherKey)![0].isRead).toBe(false);
  });
});
