"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Shield, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { AiChatWindow } from "@/features/ai/components/AiChatWindow";
import {
  AiErrorState,
  AiLoadingSkeleton,
} from "@/features/ai/components/AiStatusPrimitives";
import { AiReportCard, AiUsageCard } from "@/features/ai/components/AiResultCards";
import { aiAnalyticsApi } from "@/services/api/ai/aiAnalytics.api";
import { aiUsageApi } from "@/services/api/ai/aiUsage.api";
import { useAuthStore } from "@/stores/auth.store";
import type { AiReportRecord, AiUsageSummary } from "@/types/ai.types";

export default function AdminAiPage() {
  const t = useTranslations("aiCenter");
  const user = useAuthStore((s) => s.user);
  const [usage, setUsage] = useState<AiUsageSummary | null>(null);
  const [report, setReport] = useState<AiReportRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const u = await aiUsageApi.getUsage("platform");
        setUsage(u);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("admin.unauthorized"));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [t]);

  if (user && user.role !== "admin") {
    return (
      <AiCenterShell title={t("admin.title")}>
        <AiErrorState message={t("admin.unauthorized")} />
      </AiCenterShell>
    );
  }

  const handlePlatformReport = async () => {
    const rep = await aiAnalyticsApi.generateReport({
      scope: "platform",
      period: "weekly",
    });
    setReport(rep);
  };

  return (
    <AiCenterShell
      title={t("admin.title")}
      description={t("admin.description")}
    >
      <div className="space-y-6">
        {loading ? <AiLoadingSkeleton rows={2} /> : null}
        {error ? <AiErrorState message={error} /> : null}
        {usage ? <AiUsageCard usage={usage} /> : null}

        <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#2d5ea8]" />
              <h2 className="text-sm font-bold text-slate-900">
                {t("admin.reportTitle")}
              </h2>
            </div>
            <Button
              size="sm"
              onClick={() => void handlePlatformReport()}
              className="rounded-full bg-[#2d5ea8] px-4 text-white hover:bg-[#1d427c]"
            >
              <Sparkles className="me-1.5 h-3.5 w-3.5" />
              {t("admin.generateWeeklyBtn")}
            </Button>
          </div>
          {report ? <AiReportCard report={report} /> : null}
        </div>

        <AiChatWindow
          title={t("admin.chatTitle")}
          subtitle={t("admin.chatSubtitle")}
        />
      </div>
    </AiCenterShell>
  );
}
