// Centralized TanStack Query keys for notifications
// Exported as a constant object for easy import throughout the frontend

export const notificationKeys = {
  all: ["notifications"] as const,

  // User‑level root: ["notifications", userId]
  user: (userId: string) => [...notificationKeys.all, userId] as const,

  // Paginated list: ["notifications", userId, "list", { page, limit }]
  list: (
    userId: string,
    params: { page: number; limit: number }
  ) => [...notificationKeys.user(userId), "list", params] as const,

  // Unread count: ["notifications", userId, "unread-count"]
  unreadCount: (userId: string) =>
    [...notificationKeys.user(userId), "unread-count"] as const,

  // Individual notification detail (currently unused but reserved)
  detail: (userId: string, id: string) =>
    [...notificationKeys.user(userId), "detail", id] as const,
};
