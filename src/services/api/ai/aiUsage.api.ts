import { apiClient, isMockApiMode } from "@/services/api-client";
import type { AiUsageSummary } from "@/types/ai.types";

export const aiUsageApi = {
  async getUsage(scope?: "user" | "pharmacy" | "platform"): Promise<AiUsageSummary> {
    if (isMockApiMode()) {
      return {
        totals: {
          requestCount: 42,
          failedCount: 1,
          inputTokens: 18420,
          outputTokens: 9310,
          audioMinutes: 4.5,
          estimatedCost: 0.0084,
        },
        quota: {
          allowed: true,
          usedToday: 12,
          dailyLimit: scope === "platform" ? 2000 : scope === "pharmacy" ? 500 : 100,
        },
        recentLogs: [
          {
            _id: "log_1",
            feature: "chat_customer",
            model: "gemini-2.5-flash",
            inputTokens: 420,
            outputTokens: 180,
            requestStatus: "success",
            createdAt: new Date().toISOString(),
          },
          {
            _id: "log_2",
            feature: "prescription_analyze",
            model: "gemini-2.5-flash",
            inputTokens: 1250,
            outputTokens: 340,
            requestStatus: "success",
            createdAt: new Date().toISOString(),
          },
        ],
      };
    }

    const url = scope ? `/ai/usage?scope=${scope}` : "/ai/usage";
    const res = await apiClient.get<AiUsageSummary>(url);
    return res.data;
  },

  async getSettings(): Promise<{
    aiEnabled: boolean;
    defaultLanguage: string;
    dailyLimits: { user: number; pharmacy: number; admin: number };
    models?: Record<string, string>;
    features: Array<{
      featureKey: string;
      enabled: boolean;
      allowedRoles: string[];
    }>;
  }> {
    if (isMockApiMode()) {
      return {
        aiEnabled: true,
        defaultLanguage: "ar",
        dailyLimits: { user: 100, pharmacy: 500, admin: 2000 },
        models: {
          chat: "gemini-2.5-flash",
          reasoning: "gemini-2.5-pro",
          multimodal: "gemini-2.5-flash",
          live: "gemini-2.5-flash-native-audio-preview-12-2025",
          tts: "gemini-2.5-flash-preview-tts",
          embedding: "text-embedding-004",
        },
        features: [
          { featureKey: "ai_chat", enabled: true, allowedRoles: ["customer", "pharmacist", "pharmacy_owner", "admin"] },
          { featureKey: "ai_prescription_ocr", enabled: true, allowedRoles: ["customer", "pharmacist", "pharmacy_owner", "admin"] },
          { featureKey: "ai_voice_live", enabled: true, allowedRoles: ["customer", "pharmacist", "pharmacy_owner", "admin"] },
        ],
      };
    }

    const res = await apiClient.get<{
      aiEnabled: boolean;
      defaultLanguage: string;
      dailyLimits: { user: number; pharmacy: number; admin: number };
      models?: Record<string, string>;
      features: Array<{
        featureKey: string;
        enabled: boolean;
        allowedRoles: string[];
      }>;
    }>("/ai/settings");
    return res.data;
  },

  async updateFeatureSetting(
    featureKey: string,
    payload: { enabled?: boolean; allowedRoles?: string[] },
  ) {
    if (isMockApiMode()) {
      return { featureKey, ...payload };
    }
    const res = await apiClient.patch(`/ai/settings/${featureKey}`, payload);
    return res.data;
  },
};
