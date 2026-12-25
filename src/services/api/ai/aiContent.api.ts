import { apiClient, isMockApiMode } from "@/services/api-client";
import type { AiLanguage } from "@/types/ai.types";

export const aiContentApi = {
  async generateProductDescription(payload: {
    medicineId?: string;
    name?: string;
    genericName?: string;
    dosageForm?: string;
    strength?: string;
    packSize?: string;
    targetLanguage: AiLanguage;
  }): Promise<{
    draft: string;
    targetLanguage: AiLanguage;
    isDraft: boolean;
    requiresReview: boolean;
  }> {
    if (isMockApiMode()) {
      const title = payload.name || "Selected Medicine";
      const draft =
        payload.targetLanguage === "en"
          ? `[AI Draft] ${title} (${payload.genericName || "Verified Catalog Item"}) — ${payload.dosageForm || "Tablet"} ${payload.strength || ""}. Pack: ${payload.packSize || "Standard"}. Always consult a licensed pharmacist before use.`
          : `[مسودة ذكاء اصطناعي] ${title} (${payload.genericName || "صنف معتمد"}) — ${payload.dosageForm || "أقراص"} ${payload.strength || ""}. العبوة: ${payload.packSize || "قياسية"}. يرجى استشارة الصيدلي المختص قبل الاستخدام.`;
      return {
        draft,
        targetLanguage: payload.targetLanguage,
        isDraft: true,
        requiresReview: true,
      };
    }

    const res = await apiClient.post<{
      draft: string;
      targetLanguage: AiLanguage;
      isDraft: boolean;
      requiresReview: boolean;
    }>("/ai/content/product-description", payload, { timeout: 90000 });
    return res.data;
  },

  async translate(payload: {
    text: string;
    sourceLanguage: "ar" | "en";
    targetLanguage: "ar" | "en";
  }) {
    if (isMockApiMode()) {
      return {
        translatedText: payload.text,
        isDraft: true,
        requiresReview: true,
      };
    }
    const res = await apiClient.post<{ translatedText: string; isDraft: boolean; requiresReview: boolean }>("/ai/content/translate", payload);
    return res.data;
  },
};
