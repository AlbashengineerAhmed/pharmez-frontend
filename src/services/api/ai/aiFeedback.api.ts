import { apiClient, isMockApiMode } from "@/services/api-client";

export const aiFeedbackApi = {
  async submit(
    messageId: string,
    payload: { rating: "up" | "down"; feedbackText?: string },
  ) {
    if (isMockApiMode()) {
      return { messageId, ...payload };
    }
    const res = await apiClient.post(`/ai/messages/${messageId}/feedback`, payload);
    return res.data;
  },
};
