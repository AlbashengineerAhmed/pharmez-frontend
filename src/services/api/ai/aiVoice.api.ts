import { apiClient, isMockApiMode } from "@/services/api-client";
import type { AiLanguage, AiLiveVoiceSession } from "@/types/ai.types";

export const aiVoiceApi = {
  async transcribe(payload: {
    audioBlob: Blob;
    language?: AiLanguage;
    durationSeconds?: number;
    speakResponse?: boolean;
  }): Promise<{
    transcript: string;
    reply: string;
    language: AiLanguage;
    durationSeconds: number;
    audioStored: boolean;
    tts?: {
      audioBase64: string | null;
      mimeType: string;
      fallbackToText: boolean;
    } | null;
  }> {
    if (isMockApiMode()) {
      const lang = payload.language ?? "ar";
      return {
        transcript:
          lang === "en"
            ? "Where is my pharmacy order?"
            : "أين طلبي من الصيدلية؟",
        reply:
          lang === "en"
            ? "Your latest order is currently being prepared by the pharmacy."
            : "طلبك الأخير قيد التحضير الآن في الصيدلية.",
        language: lang,
        durationSeconds: payload.durationSeconds ?? 3,
        audioStored: false,
        tts: { audioBase64: null, mimeType: "audio/wav", fallbackToText: true },
      };
    }

    const formData = new FormData();
    formData.append("audio", payload.audioBlob, "recording.webm");
    if (payload.language) formData.append("language", payload.language);
    if (payload.durationSeconds !== undefined) {
      formData.append("durationSeconds", String(payload.durationSeconds));
    }
    if (payload.speakResponse !== undefined) {
      formData.append("speakResponse", String(payload.speakResponse));
    }

    const res = await apiClient.post<{
      transcript: string;
      reply: string;
      language: AiLanguage;
      durationSeconds: number;
      audioStored: boolean;
      tts?: {
        audioBase64: string | null;
        mimeType: string;
        fallbackToText: boolean;
      } | null;
    }>("/ai/voice/transcribe", formData);
    return res.data;
  },

  async speak(payload: { text: string; language?: AiLanguage }) {
    if (isMockApiMode()) {
      return { audioBase64: null, mimeType: "audio/wav", fallbackToText: true };
    }
    const res = await apiClient.post<{ audioBase64: string | null; mimeType: string; fallbackToText: boolean }>("/ai/voice/speak", payload);
    return res.data;
  },

  async createLiveSession(payload: {
    language?: AiLanguage;
    consentForAudioRetention?: boolean;
  }): Promise<AiLiveVoiceSession> {
    if (isMockApiMode()) {
      return {
        sessionId: `live_${Date.now()}`,
        ephemeralToken: `mock_ephemeral_${Date.now()}`,
        isMockSession: true,
        model: "gemini-2.5-flash-native-audio-preview-12-2025",
        language: payload.language ?? "ar",
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
        status: "active",
      };
    }
    const res = await apiClient.post<AiLiveVoiceSession>(
      "/ai/voice/sessions",
      payload,
    );
    return res.data;
  },

  async endLiveSession(sessionId: string, durationSeconds?: number) {
    if (isMockApiMode()) {
      return { sessionId, status: "ended", durationSeconds: durationSeconds ?? 0 };
    }
    const res = await apiClient.post<AiLiveVoiceSession>(
      `/ai/voice/sessions/${sessionId}/end`,
      { durationSeconds },
    );
    return res.data;
  },
};
