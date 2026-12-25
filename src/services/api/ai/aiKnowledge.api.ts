import { apiClient, isMockApiMode } from "@/services/api-client";
import type { AiKnowledgeDocRecord, AiLanguage } from "@/types/ai.types";

const mockDocs: AiKnowledgeDocRecord[] = [
  {
    _id: "kb_1",
    title: "Prescription Upload & Verification Policy",
    sourceType: "pharmacy_policy",
    sourceReference: "POL-RX-01",
    language: "both",
    version: 1,
    status: "indexed",
    chunkCount: 2,
    rawText:
      "All prescription-only (Rx) medicines require uploading a clear prescription photo or PDF. A licensed pharmacist must verify the original document before dispensing.",
    createdAt: new Date().toISOString(),
  },
  {
    _id: "kb_2",
    title: "Delivery & Return Policy",
    sourceType: "delivery_policy",
    sourceReference: "POL-DEL-02",
    language: "both",
    version: 1,
    status: "indexed",
    chunkCount: 2,
    rawText:
      "Orders are delivered from the selected licensed pharmacy within 30-60 minutes. Cold-chain and opened medicines cannot be returned unless damaged on arrival.",
    createdAt: new Date().toISOString(),
  },
];

export const aiKnowledgeApi = {
  async listDocuments(sourceType?: string): Promise<AiKnowledgeDocRecord[]> {
    if (isMockApiMode()) {
      return sourceType
        ? mockDocs.filter((d) => d.sourceType === sourceType)
        : mockDocs;
    }
    const url = sourceType
      ? `/ai/knowledge/documents?sourceType=${encodeURIComponent(sourceType)}`
      : "/ai/knowledge/documents";
    const res = await apiClient.get<
      AiKnowledgeDocRecord[] | { items?: AiKnowledgeDocRecord[] }
    >(url);
    const raw = res.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray((raw as { items?: AiKnowledgeDocRecord[] })?.items)) return (raw as { items: AiKnowledgeDocRecord[] }).items;
    return [];
  },

  async createDocument(payload: {
    title: string;
    sourceType: AiKnowledgeDocRecord["sourceType"];
    sourceReference?: string;
    language?: "ar" | "en" | "both";
    rawText: string;
  }): Promise<AiKnowledgeDocRecord> {
    if (isMockApiMode()) {
      const doc: AiKnowledgeDocRecord = {
        _id: `kb_${Date.now()}`,
        title: payload.title,
        sourceType: payload.sourceType,
        sourceReference: payload.sourceReference ?? "",
        language: payload.language ?? "both",
        version: 1,
        status: "indexed",
        chunkCount: Math.max(1, Math.ceil(payload.rawText.length / 600)),
        rawText: payload.rawText,
        createdAt: new Date().toISOString(),
      };
      mockDocs.unshift(doc);
      return doc;
    }
    const res = await apiClient.post<AiKnowledgeDocRecord>(
      "/ai/knowledge/documents",
      payload,
    );
    return res.data;
  },

  async reindexDocument(id: string): Promise<AiKnowledgeDocRecord> {
    if (isMockApiMode()) {
      const found = mockDocs.find((d) => d._id === id);
      if (found) found.version += 1;
      return found ?? mockDocs[0];
    }
    const res = await apiClient.post<AiKnowledgeDocRecord>(
      `/ai/knowledge/documents/${id}/reindex`,
    );
    return res.data;
  },

  async deleteDocument(id: string): Promise<void> {
    if (isMockApiMode()) {
      const idx = mockDocs.findIndex((d) => d._id === id);
      if (idx >= 0) mockDocs.splice(idx, 1);
      return;
    }
    await apiClient.delete(`/ai/knowledge/documents/${id}`);
  },

  async search(payload: { query: string; language?: AiLanguage }): Promise<{
    answer: string;
    grounded: boolean;
    sources: Array<{
      documentId: string;
      title: string;
      sourceType: string;
      sourceReference?: string;
      excerpt: string;
      score: number;
    }>;
  }> {
    if (isMockApiMode()) {
      const q = payload.query.toLowerCase();
      const matched = mockDocs.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.rawText.toLowerCase().includes(q),
      );
      if (matched.length === 0) {
        return {
          answer:
            payload.language === "ar"
              ? "لم يتم العثور على مصدر موثوق في قاعدة المعرفة. يرجى التواصل مع الدعم."
              : "No reliable source was found in the knowledge base. Please contact Pharmez Support.",
          grounded: false,
          sources: [],
        };
      }
      return {
        answer: matched[0].rawText,
        grounded: true,
        sources: matched.map((d) => ({
          documentId: d._id,
          title: d.title,
          sourceType: d.sourceType,
          sourceReference: d.sourceReference,
          excerpt: d.rawText,
          score: 0.91,
        })),
      };
    }

    const res = await apiClient.post<{
      answer: string;
      grounded: boolean;
      sources: Array<{
        documentId: string;
        title: string;
        sourceType: string;
        sourceReference?: string;
        excerpt: string;
        score: number;
      }>;
    }>("/ai/knowledge/search", payload, { timeout: 90000 });
    return res.data;
  },
};
