"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Bot,
  Loader2,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import type { AiLanguage } from "@/types/ai.types";
import { aiFeedbackApi } from "@/services/api/ai/aiFeedback.api";

export function AiTypingIndicator({ label }: { label?: string }) {
  const t = useTranslations("aiCenter");
  return (
    <div
      className="flex items-center gap-2 rounded-2xl border border-[#d8d2c3] bg-[#efece4] px-4 py-2.5 text-sm text-[#1d427c] w-fit"
      role="status"
      aria-live="polite"
    >
      <Bot className="h-4 w-4 text-[#2d5ea8] animate-pulse" />
      <span>{label ?? t("chat.thinking")}</span>
      <span className="flex gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-[#2d5ea8] animate-bounce" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#2d5ea8] animate-bounce [animation-delay:120ms]" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#2d5ea8] animate-bounce [animation-delay:240ms]" />
      </span>
    </div>
  );
}

export function AiLoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-16 w-full animate-pulse rounded-2xl bg-[#efece4]"
        />
      ))}
    </div>
  );
}

export function AiEmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-[#d8d2c3] bg-[#efece4]/60 p-8 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#2d5ea8]/10 text-[#2d5ea8]">
        {icon ?? <Bot className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function AiErrorState({
  message,
  onRetry,
  retryLabel,
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  const t = useTranslations("aiCenter");
  return (
    <div
      className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center"
      role="alert"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
        <span>{message}</span>
      </div>
      {onRetry ? (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <RefreshCw className="me-1.5 h-3.5 w-3.5" />
          {retryLabel ?? t("chat.retry")}
        </Button>
      ) : null}
    </div>
  );
}

export function AiFeedback({ messageId }: { messageId: string }) {
  const t = useTranslations("aiCenter");
  const [selected, setSelected] = useState<"up" | "down" | null>(null);
  const [saving, setSaving] = useState(false);

  const handleVote = async (rating: "up" | "down") => {
    setSaving(true);
    try {
      await aiFeedbackApi.submit(messageId, { rating });
      setSelected(rating);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        disabled={saving}
        onClick={() => handleVote("up")}
        aria-label={t("chat.helpfulAria")}
        className={cn(
          "rounded-md p-1 text-slate-400 transition hover:bg-[#efece4] hover:text-[#2d5ea8]",
          selected === "up" && "bg-[#2d5ea8]/10 text-[#2d5ea8]",
        )}
      >
        {saving && selected === "up" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ThumbsUp className="h-3.5 w-3.5" />
        )}
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={() => handleVote("down")}
        aria-label={t("chat.unhelpfulAria")}
        className={cn(
          "rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-700",
          selected === "down" && "bg-red-100 text-red-700",
        )}
      >
        <ThumbsDown className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ConfidenceIndicator({ confidence }: { confidence: number }) {
  const t = useTranslations("aiCenter");
  const pct = Math.round(Math.min(1, Math.max(0, confidence)) * 100);
  const tone =
    pct >= 80
      ? "bg-[#2d5ea8]/10 text-[#1d427c] border-[#2d5ea8]/25"
      : pct >= 55
        ? "bg-amber-100 text-amber-900 border-amber-200"
        : "bg-red-100 text-red-800 border-red-200";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        tone,
      )}
    >
      {t("prescriptions.legibility")}: {pct}%
    </span>
  );
}

export function UncertaintyWarning({
  warnings,
}: {
  warnings: string[];
}) {
  const t = useTranslations("aiCenter");
  if (!warnings.length) return null;
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
      <div className="flex items-center gap-1.5 font-semibold">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
        <span>{t("prescriptions.needsVerification")}</span>
      </div>
      <ul className="mt-1 list-disc space-y-0.5 ps-4">
        {warnings.map((w, i) => (
          <li key={i}>{w}</li>
        ))}
      </ul>
    </div>
  );
}

export function AiLanguageSelector({
  value,
  onChange,
}: {
  value: AiLanguage;
  onChange: (lang: AiLanguage) => void;
}) {
  return (
    <select
      aria-label="AI Language"
      value={value}
      onChange={(e) => onChange(e.target.value as AiLanguage)}
      className="rounded-full border border-[#d8d2c3] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#2d5ea8] focus:outline-none"
    >
      <option value="ar">العربية (الفصحى)</option>
      <option value="ar-EG">المصرية (مصري)</option>
      <option value="en">English</option>
    </select>
  );
}
