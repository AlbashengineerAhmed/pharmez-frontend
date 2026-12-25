import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { useAuthStore } from "@/stores/auth.store";
import { mapFrontendRoleToBackend, mapNotification } from "./mappers";
import type { NotificationItem, UserRole } from "@/types";

export const notificationsApi = {
  async getUnreadCount(): Promise<number> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<number>("/notifications/unread-count");
        return typeof data === "number" ? data : 0;
      },
      async () => {
        const db = getMockDb();
        const user = useAuthStore.getState().user;
        if (!user) return 0;
        const filtered = db.notifications.filter(
          (n) =>
            !n.isRead &&
            ((n as NotificationItem & { recipientId?: string }).recipientId === user.id ||
              n.targetRole === undefined ||
              n.targetRole === "all" ||
              n.targetRole === user.role),
        );
        return filtered.length;
      },
    );
  },

  async listNotifications(params?: {
    page?: number;
    limit?: number;
    role?: UserRole;
  }): Promise<NotificationItem[]> {
    const { page = 1, limit = 100, role } = params ?? {};
    return executeApiRequest(
      async () => {
        if (!useAuthStore.getState().user) return [];
        const { data } = await apiClient.get<unknown[]>("/notifications", {
          params: { page, limit },
        });
        return Array.isArray(data) ? data.map(mapNotification) : [];
      },
      async () => {
        const db = getMockDb();
        let items = db.notifications;
        if (role) {
          items = items.filter(
            (n) => !n.targetRole || n.targetRole === "all" || n.targetRole === role,
          );
        }
        const start = (page - 1) * limit;
        return items.slice(start, start + limit).map(mapNotification);
      },
    );
  },

  async markAsRead(id: string): Promise<void> {
    return executeApiRequest(
      async () => {
        await apiClient.patch(`/notifications/${id}/read`);
      },
      async () => {
        const db = getMockDb();
        db.notifications = db.notifications.map((n) =>
          n.id === id ? { ...n, isRead: true } : n,
        );
        saveMockDb(db);
      },
    );
  },

  async markAllAsRead(): Promise<void> {
    return executeApiRequest(
      async () => {
        await apiClient.patch("/notifications/read-all");
      },
      async () => {
        const db = getMockDb();
        db.notifications = db.notifications.map((n) => ({ ...n, isRead: true }));
        saveMockDb(db);
      },
    );
  },

  async broadcastNotification(
    payload: Omit<NotificationItem, "id" | "isRead" | "createdAt">,
  ): Promise<NotificationItem> {
    return executeApiRequest(
      async () => {
        const dto: Record<string, unknown> = {
          title: payload.title,
          titleAr: payload.titleAr,
          body: payload.body,
          bodyAr: payload.bodyAr,
          type: payload.type === "system" ? "system" : payload.type,
        };
        if (payload.targetRole && payload.targetRole !== "all") {
          dto.targetRole = mapFrontendRoleToBackend(payload.targetRole);
        }
        const { data } = await apiClient.post<unknown>(
          "/notifications/broadcast",
          dto,
        );
        return mapNotification(data);
      },
      async () => {
        const db = getMockDb();
        const created: NotificationItem = {
          ...payload,
          id: `not-${Date.now()}`,
          isRead: false,
          createdAt: new Date().toISOString(),
        };
        db.notifications.unshift(created);
        saveMockDb(db);
        return created;
      },
    );
  },
};
