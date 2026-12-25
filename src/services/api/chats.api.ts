import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { useAuthStore } from "@/stores/auth.store";
import { mapChatMessage, mapChatThread } from "./mappers";
import type { ChatMessage, ChatThread, UserRole } from "@/types";

export const chatsApi = {
  async listThreads(params?: {
    customerId?: string;
    pharmacyId?: string;
  }): Promise<ChatThread[]> {
    return executeApiRequest(
      async () => {
        if (!useAuthStore.getState().user) return [];
        const { data } = await apiClient.get<unknown[]>("/chats/threads", {
          params: { limit: 50 },
        });
        const threads = Array.isArray(data) ? data : [];
        const enriched = await Promise.all(
          threads.map(async (raw) => {
            const base = mapChatThread(raw, []);
            try {
              const messages = await chatsApi.getMessages(base.id);
              return { ...base, messages };
            } catch {
              return base;
            }
          })
        );
        return enriched;
      },
      async () => {
        const db = getMockDb();
        return db.chatThreads.filter((t) => {
          const matchC = !params?.customerId || t.customerId === params.customerId;
          const matchP = !params?.pharmacyId || t.pharmacyId === params.pharmacyId;
          return matchC && matchP;
        });
      }
    );
  },

  async getMessages(threadId: string): Promise<ChatMessage[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>(
          `/chats/threads/${threadId}/messages`,
          { params: { limit: 100 } }
        );
        const mapped = Array.isArray(data) ? data.map(mapChatMessage) : [];
        return [...mapped].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      },
      async () => {
        const db = getMockDb();
        return db.chatThreads.find((t) => t.id === threadId)?.messages ?? [];
      }
    );
  },

  async sendMessage(payload: {
    threadId: string;
    senderId: string;
    senderName: string;
    senderRole: UserRole;
    content: string;
    attachmentName?: string;
  }): Promise<ChatMessage> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>(
          `/chats/threads/${payload.threadId}/messages`,
          {
            content: payload.content,
            attachments: payload.attachmentName ? [payload.attachmentName] : [],
          }
        );
        return mapChatMessage(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.chatThreads.findIndex((t) => t.id === payload.threadId);
        if (idx < 0) throw { statusCode: 404, message: "Chat thread not found" };
        const msg: ChatMessage = {
          id: `msg-${Date.now()}`,
          threadId: payload.threadId,
          senderId: payload.senderId,
          senderName: payload.senderName,
          senderRole: payload.senderRole,
          content: payload.content,
          attachmentName: payload.attachmentName,
          createdAt: new Date().toISOString(),
          isRead: true,
        };
        db.chatThreads[idx] = {
          ...db.chatThreads[idx],
          lastMessage: payload.content,
          lastMessageAt: msg.createdAt,
          unreadCount: 0,
          messages: [...db.chatThreads[idx].messages, msg],
        };
        saveMockDb(db);
        return msg;
      }
    );
  },

  async startThread(payload: {
    customerId: string;
    customerName: string;
    pharmacyId: string;
  }): Promise<ChatThread> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/chats/threads", {
          pharmacyId: payload.pharmacyId,
        });
        return mapChatThread(data, []);
      },
      async () => {
        const db = getMockDb();
        const existing = db.chatThreads.find(
          (t) =>
            t.customerId === payload.customerId &&
            t.pharmacyId === payload.pharmacyId
        );
        if (existing) return existing;
        const pharmacy =
          db.pharmacies.find((p) => p.id === payload.pharmacyId) ?? db.pharmacies[0];
        const created: ChatThread = {
          id: `cht-${Date.now()}`,
          customerId: payload.customerId,
          customerName: payload.customerName,
          pharmacyId: pharmacy.id,
          pharmacyName: pharmacy.name,
          pharmacyNameAr: pharmacy.nameAr,
          lastMessage: "Conversation started",
          lastMessageAt: new Date().toISOString(),
          unreadCount: 0,
          messages: [],
        };
        db.chatThreads.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async toggleFlagThread(
    threadId: string,
    currentFlag?: boolean
  ): Promise<ChatThread> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<unknown>(
          `/chats/threads/${threadId}/flag`,
          { isFlagged: currentFlag !== undefined ? !currentFlag : true }
        );
        return mapChatThread(data, []);
      },
      async () => {
        const db = getMockDb();
        const idx = db.chatThreads.findIndex((t) => t.id === threadId);
        if (idx < 0) throw { statusCode: 404, message: "Thread not found" };
        db.chatThreads[idx] = {
          ...db.chatThreads[idx],
          isFlagged: !db.chatThreads[idx].isFlagged,
        };
        saveMockDb(db);
        return db.chatThreads[idx];
      }
    );
  },
};
