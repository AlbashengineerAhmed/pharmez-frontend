"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, CheckCircle2, FileText, Upload, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { aiPrescriptionApi } from "@/services/api/ai/aiPrescription.api";
import type { AiPrescriptionAnalysisRecord } from "@/types/ai.types";
import { ConfidenceIndicator, UncertaintyWarning } from "./AiStatusPrimitives";

export function AiFileUploader({
  onUploaded,
  pharmacyId,
}: {
  onUploaded: (analysis: AiPrescriptionAnalysisRecord) => void;
  pharmacyId?: string;
}) {
  const t = useTranslations("aiCenter");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelect = (selected: File | null) => {
    setError(null);
    if (!selected) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowed.includes(selected.type)) {
      setError(t("prescriptions.unsupportedType"));
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError(t("prescriptions.fileTooLarge"));
      return;
    }
    setFile(selected);
    if (selected.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const analysis = await aiPrescriptionApi.analyze({ file, pharmacyId });
      onUploaded(analysis);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("prescriptions.unsupportedType"),
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-4">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d8d2c3] bg-[#efece4]/60 p-6 text-center transition hover:border-[#2d5ea8] hover:bg-[#efece4]">
        <Upload className="mb-2 h-7 w-7 text-[#2d5ea8]" />
        <span className="text-sm font-bold text-slate-900">
          {t("prescriptions.uploadTitle")}
        </span>
        <span className="mt-1 text-xs text-slate-500">
          {t("prescriptions.uploadHint")}
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          capture="environment"
          className="hidden"
          onChange={(e) => handleSelect(e.target.files?.[0] ?? null)}
        />
      </label>

      {error ? (
        <p className="text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      {file ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e2ddd0] bg-[#f8f6f1] p-3">
          <div className="flex items-center gap-3">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Prescription preview"
                className="h-12 w-12 rounded-xl object-cover border border-[#d8d2c3]"
              />
            ) : (
              <FileText className="h-8 w-8 text-[#2d5ea8]" />
            )}
            <div>
              <p className="text-xs font-bold text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-[#d8d2c3]"
              onClick={() => {
                setFile(null);
                setPreviewUrl(null);
              }}
            >
              {t("prescriptions.remove")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={uploading}
              onClick={() => void handleAnalyze()}
              className="rounded-full bg-[#2d5ea8] px-4 text-white hover:bg-[#1d427c]"
            >
              {uploading
                ? t("prescriptions.analyzingBtn")
                : t("prescriptions.analyzeBtn")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function PrescriptionPreview({
  analysis,
}: {
  analysis: AiPrescriptionAnalysisRecord;
}) {
  const t = useTranslations("aiCenter");
  return (
    <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">
          {t("prescriptions.originalRefTitle")}
        </h3>
        <span className="rounded-full bg-[#efece4] px-3 py-0.5 text-xs font-semibold text-[#1d427c]">
          {analysis.processingStatus}
        </span>
      </div>
      <p className="text-xs font-mono text-slate-500 break-all">
        {analysis.fileKey}
      </p>
      {analysis.signedPreviewUrl ? (
        <a
          href={analysis.signedPreviewUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-block text-xs font-bold text-[#2d5ea8] underline"
        >
          {t("prescriptions.openSignedLink")} →
        </a>
      ) : null}
    </div>
  );
}

export function PrescriptionExtractionPanel({
  analysis,
}: {
  analysis: AiPrescriptionAnalysisRecord;
}) {
  const t = useTranslations("aiCenter");
  const data = analysis.extractedData;
  if (!data) return null;

  return (
    <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-4">
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-950 flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
        <span>{t("prescriptions.draftWarning")}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-xl bg-[#f8f6f1] p-2.5">
          <span className="text-slate-500">{t("prescriptions.languageLabel")}:</span>{" "}
          <span className="font-semibold">{data.documentLanguage}</span>
        </div>
        <div className="rounded-xl bg-[#f8f6f1] p-2.5">
          <span className="text-slate-500">{t("prescriptions.prescriberLabel")}:</span>{" "}
          <span className="font-semibold">
            {data.prescriberName ?? t("prescriptions.unreadableNull")}
          </span>
        </div>
        <div className="rounded-xl bg-[#f8f6f1] p-2.5">
          <span className="text-slate-500">{t("prescriptions.dateLabel")}:</span>{" "}
          <span className="font-semibold">
            {data.prescriptionDate ?? t("prescriptions.unreadableNull")}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-900">
          {t("prescriptions.extractedItemsTitle")}
        </h4>
        {data.items.map((item, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-[#e2ddd0] p-3.5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">{item.rawText}</p>
              <ConfidenceIndicator confidence={item.confidence} />
            </div>
            <p className="text-xs text-slate-600">
              {item.strengthText ?? "—"} • {item.formText ?? "—"} •{" "}
              {item.quantityText ?? "—"} • {item.directionsText ?? "—"}
            </p>
            <UncertaintyWarning warnings={item.uncertainty} />
            {item.possibleCatalogMatches.length > 0 ? (
              <div className="rounded-xl bg-[#efece4] p-2.5 text-xs">
                <p className="font-bold text-[#1d427c]">
                  {t("prescriptions.possibleMatches")}
                </p>
                <ul className="mt-1 space-y-0.5 text-slate-800">
                  {item.possibleCatalogMatches.map((m) => (
                    <li key={m.medicineId}>
                      • {m.name} {m.strength} ({m.dosageForm})
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {data.unreadableSections.length > 0 ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <span className="font-semibold">{t("prescriptions.unreadableSections")}</span>{" "}
          {data.unreadableSections.join(", ")}
        </div>
      ) : null}
    </div>
  );
}

export function PrescriptionReviewForm({
  analysis,
  onUpdated,
}: {
  analysis: AiPrescriptionAnalysisRecord;
  onUpdated: (updated: AiPrescriptionAnalysisRecord) => void;
}) {
  const t = useTranslations("aiCenter");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleDecision = async (
    decision: "approved_by_pharmacist" | "rejected_by_pharmacist",
  ) => {
    setSubmitting(true);
    try {
      const updated = await aiPrescriptionApi.review(analysis._id, {
        decision,
        notes: notes || `Reviewed by pharmacist (${decision})`,
      });
      onUpdated(updated);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClarification = async () => {
    setSubmitting(true);
    try {
      const updated = await aiPrescriptionApi.requestClarification(
        analysis._id,
        notes || "Please upload a clearer prescription photo.",
      );
      onUpdated(updated);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-4">
      <h3 className="text-sm font-bold text-slate-900">
        {t("prescriptions.reviewTitle")}
      </h3>
      <textarea
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={t("prescriptions.reviewNotesPlaceholder")}
        className="w-full rounded-2xl border border-[#d8d2c3] p-3 text-sm focus:border-[#2d5ea8] focus:outline-none"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={submitting}
          onClick={() => void handleDecision("approved_by_pharmacist")}
          className="rounded-full bg-[#2d5ea8] px-5 text-white hover:bg-[#1d427c]"
        >
          <CheckCircle2 className="me-1.5 h-4 w-4" />
          {t("prescriptions.approveBtn")}
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={submitting}
          className="rounded-full"
          onClick={() => void handleDecision("rejected_by_pharmacist")}
        >
          <XCircle className="me-1.5 h-4 w-4" />
          {t("prescriptions.rejectBtn")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={submitting}
          className="rounded-full border-[#d8d2c3]"
          onClick={() => void handleClarification()}
        >
          {t("prescriptions.clarifyBtn")}
        </Button>
      </div>
    </div>
  );
}
