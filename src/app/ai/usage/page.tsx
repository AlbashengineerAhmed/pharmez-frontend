"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { AiUsageCard } from "@/features/ai/components/AiResultCards";
import {
  AiErrorState,
  AiLoadingSkeleton,
} from "@/features/ai/components/AiStatusPrimitives";
import { aiUsageApi } from "@/services/api/ai/aiUsage.api";
import type { AiUsageSummary } from "@/types/ai.types";

export default function AiUsagePage() {
  const t = useTranslations("aiCenter");
  const [usage, setUsage] = useState<AiUsageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void aiUsageApi
      .getUsage()
      .then(setUsage)
      .catch((err) =>
        setError(err instanceof Error ? err.message : t("admin.unauthorized")),
      )
      .finally(() => setLoading(false));
  }, [t]);

  return (
    <AiCenterShell
      title={t("usage.title")}
      description={t("usage.description")}
    >
      <div className="space-y-6">
        {loading ? <AiLoadingSkeleton rows={3} /> : null}
        {error ? <AiErrorState message={error} /> : null}
        {usage ? (
          <>
            <AiUsageCard usage={usage} />
            <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs">
              <h2 className="mb-3 text-sm font-bold text-slate-900">
                {t("usage.recentRequests")}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-[#e2ddd0] text-slate-500">
                    <tr>
                      <th className="py-2 text-start">{t("usage.colFeature")}</th>
                      <th className="py-2 text-start">{t("usage.colModel")}</th>
                      <th className="py-2 text-start">{t("usage.colTokens")}</th>
                      <th className="py-2 text-start">{t("usage.colStatus")}</th>
                      <th className="py-2 text-start">{t("usage.colTimestamp")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#efece4]">
                    {(usage.recentLogs ?? []).map((log) => (
                      <tr key={log._id}>
                        <td className="py-2 font-semibold text-slate-800">
                          {log.feature}
                        </td>
                        <td className="py-2 font-mono text-slate-600">
                          {log.model}
                        </td>
                        <td className="py-2 text-slate-600">
                          {log.inputTokens + log.outputTokens}
                        </td>
                        <td className="py-2">{log.requestStatus}</td>
                        <td className="py-2 text-slate-500">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AiCenterShell>
  );
}
