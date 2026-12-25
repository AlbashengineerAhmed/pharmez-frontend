import { io, type Socket } from "socket.io-client";
import { getInMemoryAccessToken, isMockApiMode } from "./api-client";

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";

let socketInstance: Socket | null = null;

export function getChatSocket(): Socket | null {
  if (isMockApiMode() || typeof window === "undefined") {
    return null;
  }

  const token = getInMemoryAccessToken();
  if (!socketInstance) {
    socketInstance = io(`${SOCKET_URL}/chats`, {
      withCredentials: true,
      autoConnect: true,
      auth: token ? { token } : undefined,
      transports: ["websocket", "polling"],
    });
  } else if (token) {
    socketInstance.auth = { token };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
  }

  return socketInstance;
}

export function disconnectChatSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

let notificationSocketInstance: Socket | null = null;

export function getNotificationSocket(): Socket | null {
  if (isMockApiMode() || typeof window === "undefined") {
    return null;
  }

  const token = getInMemoryAccessToken();
  if (!notificationSocketInstance) {
    notificationSocketInstance = io(`${SOCKET_URL}/notifications`, {
      withCredentials: true,
      autoConnect: true,
      auth: token ? { token } : undefined,
      transports: ["websocket", "polling"],
    });
  } else {
    if (token) {
      notificationSocketInstance.auth = { token };
    }
    if (!notificationSocketInstance.connected) {
      notificationSocketInstance.connect();
    }
  }

  return notificationSocketInstance;
}

export function disconnectNotificationSocket(): void {
  if (notificationSocketInstance) {
    notificationSocketInstance.disconnect();
    notificationSocketInstance = null;
  }
}
