"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { AiReportCard } from "@/features/ai/components/AiResultCards";
import { aiAnalyticsApi } from "@/services/api/ai/aiAnalytics.api";
import type { AiReportRecord } from "@/types/ai.types";

export default function AiAnalyticsPage() {
  const t = useTranslations("aiCenter");
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [reports, setReports] = useState<AiReportRecord[]>([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    void aiAnalyticsApi
      .listReports()
      .then((list) => setReports(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const created = await aiAnalyticsApi.generateReport({ period });
      setReports((prev) => [created, ...prev]);
    } finally {
      setGenerating(false);
    }
  };

  const latest = reports[0];
  const topProducts =
    (latest?.metrics?.topProducts as Array<{
      name: string;
      quantity: number;
      revenue: number;
    }>) ?? [];

  return (
    <AiCenterShell
      title={t("analytics.title")}
      description={t("analytics.description")}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#e2ddd0] bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2">
            {(["daily", "weekly", "monthly"] as const).map((p) => (
              <Button
                key={p}
                size="sm"
                variant={period === p ? "default" : "outline"}
                onClick={() => setPeriod(p)}
                className={
                  period === p
                    ? "rounded-full bg-[#2d5ea8] text-white"
                    : "rounded-full border-[#d8d2c3]"
                }
              >
                {t(`analytics.${p}`)}
              </Button>
            ))}
          </div>
          <Button
            size="sm"
            disabled={generating}
            onClick={() => void handleGenerate()}
            className="rounded-full bg-[#2d5ea8] px-4 text-white hover:bg-[#1d427c]"
          >
            {generating ? t("pharmacy.generatingBtn") : t("analytics.generateNew")}
          </Button>
        </div>

        {topProducts.length > 0 ? (
          <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs">
            <h2 className="mb-4 text-sm font-bold text-slate-900">
              {t("analytics.topProductsTitle")}
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#2d5ea8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : null}

        <div className="space-y-4">
          {reports.map((r) => (
            <AiReportCard key={r._id} report={r} />
          ))}
        </div>
      </div>
    </AiCenterShell>
  );
}
