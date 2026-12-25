import { apiClient, isMockApiMode } from "@/services/api-client";
import type { AiLanguage } from "@/types/ai.types";

export const aiSupportApi = {
  async classify(payload: { text: string; language?: AiLanguage }) {
    if (isMockApiMode()) {
      return {
        category: "order_delivery",
        intent: "track_or_report_issue",
        priority: "medium",
        suggestedQueue: "customer_support",
        requiresHumanReview: true,
      };
    }
    const res = await apiClient.post<Record<string, unknown>>(
      "/ai/support/classify",
      payload,
      { timeout: 90000 },
    );
    return res.data;
  },

  async summarize(payload: {
    subject: string;
    messages: string[];
    language?: AiLanguage;
  }) {
    if (isMockApiMode()) {
      return {
        summary: `Ticket "${payload.subject}" reviewed (${payload.messages.length} messages).`,
        suggestedReplyDraft:
          payload.language === "ar"
            ? "شكراً لتواصلك معنا. تم مراجعة طلبك وسنتابع معك فوراً."
            : "Thank you for reaching out. We have reviewed your ticket and will update you shortly.",
        isDraft: true,
        requiresHumanReview: true,
      };
    }
    const res = await apiClient.post<{
      summary: string;
      suggestedReplyDraft: string;
      isDraft: boolean;
      requiresHumanReview: boolean;
    }>("/ai/support/summarize", payload, { timeout: 90000 });
    return res.data;
  },
};
