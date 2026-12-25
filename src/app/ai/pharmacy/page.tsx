"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { AiChatWindow } from "@/features/ai/components/AiChatWindow";
import { AiReportCard } from "@/features/ai/components/AiResultCards";
import { aiAnalyticsApi } from "@/services/api/ai/aiAnalytics.api";
import { aiContentApi } from "@/services/api/ai/aiContent.api";
import type { AiLanguage, AiReportRecord } from "@/types/ai.types";

export default function PharmacyAiPage() {
  const t = useTranslations("aiCenter");
  const [report, setReport] = useState<AiReportRecord | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const [medName, setMedName] = useState("");
  const [genericName, setGenericName] = useState("");
  const [targetLang, setTargetLang] = useState<AiLanguage>("ar");
  const [draft, setDraft] = useState("");
  const [generatingDraft, setGeneratingDraft] = useState(false);

  const handleGenerateDaily = async () => {
    setLoadingReport(true);
    try {
      const rep = await aiAnalyticsApi.generateReport({
        scope: "pharmacy",
        period: "daily",
      });
      setReport(rep);
    } finally {
      setLoadingReport(false);
    }
  };

  const handleGenerateContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    setGeneratingDraft(true);
    try {
      const res = await aiContentApi.generateProductDescription({
        name: medName,
        genericName,
        targetLanguage: targetLang,
      });
      setDraft(res.draft);
    } finally {
      setGeneratingDraft(false);
    }
  };

  return (
    <AiCenterShell
      title={t("pharmacy.title")}
      description={t("pharmacy.description")}
    >
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {t("pharmacy.dailySummaryTitle")}
              </h2>
              <Button
                size="sm"
                disabled={loadingReport}
                onClick={() => void handleGenerateDaily()}
                className="rounded-full bg-[#2d5ea8] px-4 text-white hover:bg-[#1d427c]"
              >
                <Sparkles className="me-1.5 h-3.5 w-3.5" />
                {loadingReport
                  ? t("pharmacy.generatingBtn")
                  : t("pharmacy.generateDailyBtn")}
              </Button>
            </div>
            {report ? (
              <AiReportCard report={report} />
            ) : (
              <p className="text-xs text-slate-500">
                {t("pharmacy.dailyEmptyHint")}
              </p>
            )}
          </div>

          <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              {t("pharmacy.contentGenTitle")}
            </h2>
            <form onSubmit={handleGenerateContent} className="space-y-3">
              <input
                type="text"
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
                placeholder={t("pharmacy.medNamePlaceholder")}
                className="w-full rounded-xl border border-[#d8d2c3] px-3 py-2 text-sm focus:border-[#2d5ea8] focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={genericName}
                  onChange={(e) => setGenericName(e.target.value)}
                  placeholder={t("pharmacy.genericNamePlaceholder")}
                  className="flex-1 rounded-xl border border-[#d8d2c3] px-3 py-2 text-sm focus:border-[#2d5ea8] focus:outline-none"
                />
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value as AiLanguage)}
                  className="rounded-xl border border-[#d8d2c3] px-3 py-2 text-sm"
                >
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </div>
              <Button
                type="submit"
                size="sm"
                disabled={generatingDraft}
                className="rounded-full bg-[#2d5ea8] px-4 text-white hover:bg-[#1d427c]"
              >
                {generatingDraft
                  ? t("pharmacy.draftingBtn")
                  : t("pharmacy.generateDraftBtn")}
              </Button>
            </form>
            {draft ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs text-slate-800">
                <p className="font-semibold text-amber-800 mb-1">
                  {t("pharmacy.draftWarning")}
                </p>
                <p>{draft}</p>
              </div>
            ) : null}
          </div>
        </div>

        <AiChatWindow
          title={t("pharmacy.chatTitle")}
          subtitle={t("pharmacy.chatSubtitle")}
        />
      </div>
    </AiCenterShell>
  );
}
