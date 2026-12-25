import { apiClient, isMockApiMode } from "@/services/api-client";
import type { AiLanguage, AiReportRecord } from "@/types/ai.types";

const mockReports: AiReportRecord[] = [];

export const aiAnalyticsApi = {
  async generateReport(payload: {
    scope?: "pharmacy" | "platform";
    period: "daily" | "weekly" | "monthly" | "custom";
    fromDate?: string;
    toDate?: string;
    language?: AiLanguage;
  }): Promise<AiReportRecord> {
    if (isMockApiMode()) {
      const now = new Date();
      const from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const isPlatform = payload.scope === "platform";
      const report: AiReportRecord = {
        _id: `rep_${Date.now()}`,
        scope: isPlatform ? "platform" : "pharmacy",
        period: payload.period,
        fromDate: from.toISOString(),
        toDate: now.toISOString(),
        dataSource: "mongodb_aggregations",
        metrics: isPlatform
          ? {
              totalUsers: 1240,
              activePharmacies: 38,
              totalOrders: 412,
              completedOrders: 378,
              cancelledOrders: 14,
              cancellationRate: 3.4,
              totalSalesGmv: 148900,
              complaintsCount: 9,
            }
          : {
              totalOrders: 64,
              completedOrders: 56,
              pendingOrders: 5,
              grossRevenue: 19450,
              averageOrderValue: 303.9,
              totalInventorySkus: 210,
              lowStockCount: 12,
              expiringSoonCount: 4,
              topProducts: [
                { name: "Panadol Extra 500mg", quantity: 42, revenue: 1890 },
                { name: "Augmentin 1g", quantity: 18, revenue: 2160 },
                { name: "Concor 5mg", quantity: 15, revenue: 1275 },
              ],
            },
        explanation:
          payload.language === "ar"
            ? "تُظهر البيانات أداءً مستقراً خلال الفترة المحددة مع توفر مخزون جيد وتنبيهات محدودة للكميات المنخفضة."
            : "Performance remains steady across the selected date range, with healthy order completion and 12 low-stock items flagged for restock.",
        warnings: [],
        language: payload.language ?? "en",
        createdAt: now.toISOString(),
      };
      mockReports.unshift(report);
      return report;
    }

    const res = await apiClient.post<AiReportRecord>(
      "/ai/reports/generate",
      payload,
      { timeout: 90000 },
    );
    return res.data;
  },

  async listReports(page = 1, limit = 20): Promise<AiReportRecord[]> {
    if (isMockApiMode()) {
      return mockReports;
    }
    const res = await apiClient.get<
      AiReportRecord[] | { items?: AiReportRecord[] }
    >(`/ai/reports?page=${page}&limit=${limit}`);
    const raw = res.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray((raw as { items?: AiReportRecord[] })?.items)) return (raw as { items: AiReportRecord[] }).items;
    return [];
  },
};
