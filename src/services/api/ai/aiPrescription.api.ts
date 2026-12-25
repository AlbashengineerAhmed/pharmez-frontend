import { apiClient, isMockApiMode } from "@/services/api-client";
import type { AiPrescriptionAnalysisRecord } from "@/types/ai.types";

const mockAnalyses = new Map<string, AiPrescriptionAnalysisRecord>();

export const aiPrescriptionApi = {
  async analyze(payload: {
    file?: File;
    prescriptionId?: string;
    pharmacyId?: string;
  }): Promise<AiPrescriptionAnalysisRecord> {
    if (isMockApiMode()) {
      const id = `rx_ai_${Date.now()}`;
      const record: AiPrescriptionAnalysisRecord = {
        _id: id,
        prescriptionId: payload.prescriptionId ?? `rx_${Date.now()}`,
        pharmacyId: payload.pharmacyId ?? "pharm_mock_1",
        fileKey: `private/prescriptions/${payload.file?.name ?? "rx.png"}`,
        disclaimer:
          "AI extraction is a draft only. A qualified pharmacist must verify the original prescription before approval.",
        processingStatus: "needs_review",
        extractedData: {
          documentLanguage: "en/ar",
          extractedText: "Amoxicillin 500mg Caps #21 - 1 tab every 8 hours",
          prescriberName: "Dr. Hisham (Verify manually)",
          patientName: null,
          prescriptionDate: null,
          items: [
            {
              rawText: "Amoxicillin 500mg",
              possibleCatalogMatches: [
                {
                  medicineId: "med_mock_amox",
                  name: "Amoxil 500mg Capsules",
                  nameAr: "أموكسيل 500 مجم كبسول",
                  genericName: "Amoxicillin",
                  strength: "500mg",
                  dosageForm: "Capsule",
                  score: 0.82,
                },
              ],
              strengthText: "500mg",
              formText: "Capsules",
              quantityText: "21",
              directionsText: "Every 8 hours (verify original)",
              confidence: 0.76,
              uncertainty: ["Handwritten quantity digit"],
              requiresManualReview: true,
            },
          ],
          unreadableSections: ["Doctor stamp"],
          overallStatus: "needs_review",
        },
        confidenceMetadata: {
          averageConfidence: 0.76,
          hasUnreadableSections: true,
          model: "gemini-2.5-flash",
        },
        reviewHistory: [
          {
            status: "needs_review",
            note: "AI draft extraction completed; awaiting qualified pharmacist review",
            at: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      mockAnalyses.set(id, record);
      return record;
    }

    const formData = new FormData();
    if (payload.file) formData.append("file", payload.file);
    if (payload.prescriptionId) formData.append("prescriptionId", payload.prescriptionId);
    if (payload.pharmacyId) formData.append("pharmacyId", payload.pharmacyId);

    const res = await apiClient.post<AiPrescriptionAnalysisRecord>(
      "/ai/prescriptions/analyze",
      formData,
    );
    return res.data;
  },

  async getById(id: string): Promise<AiPrescriptionAnalysisRecord> {
    if (isMockApiMode()) {
      const found = mockAnalyses.get(id);
      if (found) return found;
      return this.analyze({ prescriptionId: id });
    }
    const res = await apiClient.get<AiPrescriptionAnalysisRecord>(
      `/ai/prescriptions/${id}`,
    );
    return res.data;
  },

  async review(
    id: string,
    payload: {
      decision: "approved_by_pharmacist" | "rejected_by_pharmacist";
      notes: string;
      editedItems?: unknown[];
    },
  ): Promise<AiPrescriptionAnalysisRecord> {
    if (isMockApiMode()) {
      const existing = await this.getById(id);
      existing.processingStatus = payload.decision;
      existing.pharmacistReview = {
        reviewerId: "pharm_user_1",
        reviewerName: "Dr. Aya (Pharmacist)",
        decision: payload.decision,
        notes: payload.notes,
        reviewedAt: new Date().toISOString(),
      };
      existing.reviewHistory.push({
        status: payload.decision,
        note: payload.notes,
        at: new Date().toISOString(),
      });
      return existing;
    }
    const res = await apiClient.post<AiPrescriptionAnalysisRecord>(
      `/ai/prescriptions/${id}/review`,
      payload,
    );
    return res.data;
  },

  async requestClarification(
    id: string,
    note: string,
  ): Promise<AiPrescriptionAnalysisRecord> {
    if (isMockApiMode()) {
      const existing = await this.getById(id);
      existing.processingStatus = "clarification_requested";
      existing.reviewHistory.push({
        status: "clarification_requested",
        note,
        at: new Date().toISOString(),
      });
      return existing;
    }
    const res = await apiClient.post<AiPrescriptionAnalysisRecord>(
      `/ai/prescriptions/${id}/request-clarification`,
      { note },
    );
    return res.data;
  },
};
