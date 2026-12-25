"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import {
  AiFileUploader,
  PrescriptionExtractionPanel,
  PrescriptionPreview,
  PrescriptionReviewForm,
} from "@/features/ai/components/AiPrescriptionWorkspace";
import type { AiPrescriptionAnalysisRecord } from "@/types/ai.types";

export default function AiPrescriptionsPage() {
  const t = useTranslations("aiCenter");
  const [analysis, setAnalysis] = useState<AiPrescriptionAnalysisRecord | null>(
    null,
  );

  return (
    <AiCenterShell
      title={t("prescriptions.title")}
      description={t("prescriptions.description")}
    >
      <div className="space-y-6">
        <AiFileUploader onUploaded={setAnalysis} />

        {analysis ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">
                {t("prescriptions.analysisId")}:{" "}
                <span className="font-mono">{analysis._id}</span>
              </p>
              <Link
                href={`/ai/prescriptions/${analysis._id}`}
                className="text-xs font-bold text-[#2d5ea8] underline"
              >
                {t("prescriptions.openReviewPage")} →
              </Link>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <PrescriptionPreview analysis={analysis} />
              <PrescriptionExtractionPanel analysis={analysis} />
            </div>
            <PrescriptionReviewForm
              analysis={analysis}
              onUpdated={setAnalysis}
            />
          </div>
        ) : null}
      </div>
    </AiCenterShell>
  );
}
