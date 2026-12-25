"use client";

import { useTranslations } from "next-intl";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import type { OrderStatus, OrderTimelineEvent } from "@/types";
import { ORDER_TIMELINE_STEPS } from "@/features/orders/domain/order-rules";
import { formatDateTime } from "@/utils/date";
import { cn } from "@/utils/cn";

export function OrderTimeline({
  currentStatus,
  events,
  locale = "en",
}: {
  currentStatus: OrderStatus;
  events: OrderTimelineEvent[];
  locale?: "en" | "ar";
}) {
  const t = useTranslations("status");
  const getStepLabel = (step: OrderStatus) =>
    step === "pending" ? t("orderPlaced") : t(step);
  const isAborted =
    currentStatus === "cancelled" ||
    currentStatus === "rejected" ||
    currentStatus === "failed_delivery";

  const completedIndex = ORDER_TIMELINE_STEPS.indexOf(currentStatus);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-6">
        {ORDER_TIMELINE_STEPS.map((step, index) => {
          const matchedEvent = events.find((e) => e.status === step);
          const isCompleted = !isAborted && (completedIndex >= index || Boolean(matchedEvent));
          const isCurrent = currentStatus === step;

          return (
            <div
              key={step}
              className={cn(
                "flex flex-col rounded-2xl border p-3 transition-colors",
                isCurrent
                  ? "border-[#2d5ea8] bg-[#eaf0fa]"
                  : isCompleted
                    ? "border-[#2d5ea8]/35 bg-white"
                    : "border-slate-200 bg-slate-50/70 opacity-70"
              )}
            >
              <div className="mb-2 flex items-center justify-between">
                {isCompleted ? (
                  <CheckCircle2 className="h-5 w-5 text-[#2d5ea8]" />
                ) : (
                  <Circle className="h-5 w-5 text-slate-300" />
                )}
                <span className="text-[11px] font-bold text-slate-400">
                  0{index + 1}
                </span>
              </div>
              <p className="text-xs font-bold text-slate-900">
                {getStepLabel(step)}
              </p>
              {matchedEvent && (
                <p className="mt-1 text-[11px] text-slate-500">
                  {formatDateTime(matchedEvent.timestamp, locale)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {isAborted && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800">
          <XCircle className="h-5 w-5 shrink-0" />
          <div>
            <p className="text-sm font-bold">
              {getStepLabel(currentStatus)}
            </p>
            {events[events.length - 1]?.note && (
              <p className="text-xs text-rose-700">
                {events[events.length - 1].note}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
