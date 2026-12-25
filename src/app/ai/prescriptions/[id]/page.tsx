"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import {
  PrescriptionExtractionPanel,
  PrescriptionPreview,
  PrescriptionReviewForm,
} from "@/features/ai/components/AiPrescriptionWorkspace";
import {
  AiErrorState,
  AiLoadingSkeleton,
} from "@/features/ai/components/AiStatusPrimitives";
import { aiPrescriptionApi } from "@/services/api/ai/aiPrescription.api";
import type { AiPrescriptionAnalysisRecord } from "@/types/ai.types";

export default function AiPrescriptionDetailPage() {
  const t = useTranslations("aiCenter");
  const params = useParams<{ id: string }>();
  const [analysis, setAnalysis] = useState<AiPrescriptionAnalysisRecord | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await aiPrescriptionApi.getById(params.id);
        setAnalysis(res);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : t("prescriptions.unsupportedType"),
        );
      } finally {
        setLoading(false);
      }
    };
    if (params.id) void load();
  }, [params.id, t]);

  return (
    <AiCenterShell
      title={t("prescriptions.detailTitle")}
      description={t("prescriptions.detailDescription")}
    >
      {loading ? <AiLoadingSkeleton rows={4} /> : null}
      {error ? <AiErrorState message={error} /> : null}
      {analysis ? (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <PrescriptionPreview analysis={analysis} />
            <PrescriptionExtractionPanel analysis={analysis} />
          </div>
          <PrescriptionReviewForm analysis={analysis} onUpdated={setAnalysis} />
        </div>
      ) : null}
    </AiCenterShell>
  );
}
