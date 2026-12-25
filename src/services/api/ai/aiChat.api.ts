import { apiClient, isMockApiMode } from "@/services/api-client";
import type {
  AiChatResponse,
  AiConversationSummary,
  AiLanguage,
  AiMessageRecord,
} from "@/types/ai.types";

const mockConversations: AiConversationSummary[] = [];
const mockMessages = new Map<string, AiMessageRecord[]>();

export const aiChatApi = {
  async sendMessage(payload: {
    conversationId?: string;
    message: string;
    language?: AiLanguage;
  }): Promise<AiChatResponse> {
    if (isMockApiMode()) {
      const convId = payload.conversationId ?? `conv_${Date.now()}`;
      const lang = payload.language ?? "ar";
      let conv = mockConversations.find((c) => c._id === convId);
      if (!conv) {
        conv = {
          _id: convId,
          ownerUserId: "mock_user",
          roleContext: "customer",
          title: payload.message.slice(0, 48),
          language: lang,
          status: "active",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        mockConversations.unshift(conv);
      }

      const userMsg: AiMessageRecord = {
        _id: `msg_u_${Date.now()}`,
        conversationId: convId,
        senderType: "user",
        content: payload.message,
        createdAt: new Date().toISOString(),
      };

      const replyContent =
        lang === "en"
          ? `I received your request: "${payload.message}". You can search verified medicines, check order status, or upload a prescription for pharmacist review.`
          : lang === "ar-EG"
            ? `وصلني سؤالك: "${payload.message}". أقدر أساعدك تدور على الأدوية المتاحة، تتابع طلباتك، أو ترفع روشتة للمراجعة من الصيدلي.`
            : `تم استلام رسالتك: "${payload.message}". يمكنك البحث في كتالوج الأدوية المعتمد، متابعة حالة الطلبات، أو رفع روشتة لمراجعة الصيدلي.`;

      const assistantMsg: AiMessageRecord = {
        _id: `msg_a_${Date.now() + 1}`,
        conversationId: convId,
        senderType: "assistant",
        content: replyContent,
        suggestedPrompts:
          lang === "en"
            ? ["Where is my order?", "Find pharmacies near my area", "How do I upload a prescription?"]
            : ["أين طلبي الآن؟", "ابحث عن دواء في الكتالوج", "كيف أرفع روشتة طبية؟"],
        model: "gemini-2.5-flash",
        createdAt: new Date().toISOString(),
      };

      const list = mockMessages.get(convId) ?? [];
      list.push(userMsg, assistantMsg);
      mockMessages.set(convId, list);

      return {
        conversation: {
          id: convId,
          title: conv.title,
          roleContext: conv.roleContext,
          language: lang,
        },
        userMessage: userMsg,
        assistantMessage: assistantMsg,
      };
    }

    const res = await apiClient.post<AiChatResponse>("/ai/chat", payload, {
      timeout: 90000,
    });
    return res.data;
  },

  async listConversations(page = 1, limit = 20): Promise<{
    items: AiConversationSummary[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    if (isMockApiMode()) {
      return {
        items: mockConversations,
        meta: { total: mockConversations.length, page, limit, totalPages: 1 },
      };
    }
    const res = await apiClient.get<
      | AiConversationSummary[]
      | { items?: AiConversationSummary[]; meta?: { total: number; page: number; limit: number; totalPages: number } }
    >(`/ai/conversations?page=${page}&limit=${limit}`);
    const rawData = res.data;
    const items = Array.isArray(rawData)
      ? rawData
      : Array.isArray((rawData as { items?: AiConversationSummary[] })?.items)
        ? (rawData as { items: AiConversationSummary[] }).items
        : [];
    const meta = (!Array.isArray(rawData) ? (rawData as { meta?: { total: number; page: number; limit: number; totalPages: number } })?.meta : undefined) ?? {
      total: items.length,
      page,
      limit,
      totalPages: 1,
    };
    return { items, meta };
  },

  async getMessages(conversationId: string): Promise<AiMessageRecord[]> {
    if (isMockApiMode()) {
      return mockMessages.get(conversationId) ?? [];
    }
    const res = await apiClient.get<
      AiMessageRecord[] | { items?: AiMessageRecord[] }
    >(`/ai/conversations/${conversationId}/messages`);
    const rawData = res.data;
    if (Array.isArray(rawData)) return rawData;
    if (Array.isArray((rawData as { items?: AiMessageRecord[] })?.items)) return (rawData as { items: AiMessageRecord[] }).items;
    return [];
  },

  async deleteConversation(conversationId: string): Promise<void> {
    if (isMockApiMode()) {
      const idx = mockConversations.findIndex((c) => c._id === conversationId);
      if (idx >= 0) mockConversations.splice(idx, 1);
      mockMessages.delete(conversationId);
      return;
    }
    await apiClient.delete(`/ai/conversations/${conversationId}`);
  },
};
