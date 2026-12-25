"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileText, XCircle } from "lucide-react";
import { toast } from "sonner";
import { pharmaciesApi } from "@/services/api";
import { useAppLocale } from "@/providers/LocaleContext";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/utils/date";

export function AdminPharmacyRequestsView() {
  const t = useTranslations("adminPortal.pharmacyRequests");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ["admin-applications"],
    queryFn: () => pharmaciesApi.listApplications(),
  });

  const decisionMutation = useMutation({
    mutationFn: ({
      id,
      decision,
      reviewNotes,
    }: {
      id: string;
      decision: "approved" | "rejected";
      reviewNotes?: string;
    }) => pharmaciesApi.reviewApplication(id, decision, reviewNotes),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-applications"] });
      queryClient.invalidateQueries({ queryKey: ["admin-pharmacies"] });
      const displayName =
        locale === "ar" && updated.pharmacyNameAr
          ? updated.pharmacyNameAr
          : updated.pharmacyName;
      toast.success(
        t("decisionToast", {
          name: displayName,
          status: tStatus(updated.status),
        })
      );
    },
  });

  if (isLoading) return <LoadingSkeleton variant="table" count={3} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          {t("title")}
        </h2>
        <p className="text-sm text-slate-500">
          {t("subtitle")}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {applications.map((app) => (
          <div
            key={app.id}
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {locale === "ar" && app.pharmacyNameAr
                    ? app.pharmacyNameAr
                    : app.pharmacyName}
                </h3>
                <p className="text-xs text-slate-500">
                  {app.ownerName} • {app.email} • {app.phone}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#2d5ea8]">
                  {app.address}, {app.city}, {app.governorate}
                </p>
              </div>
              <StatusBadge status={app.status} />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-2xl bg-[#efece4]/70 p-3 text-xs">
                <FileText className="h-4 w-4 text-[#2d5ea8] shrink-0" />
                <span className="truncate font-semibold">{app.licenseFileName}</span>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-[#efece4]/70 p-3 text-xs">
                <FileText className="h-4 w-4 text-[#2d5ea8] shrink-0" />
                <span className="truncate font-semibold">
                  {app.commercialRegisterFileName}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              {t("licenseSubmittedMeta", {
                license: app.licenseNumber,
                date: formatDateTime(app.submittedAt, locale),
              })}
            </p>

            {app.status === "pending" ? (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <Textarea
                  value={notes[app.id] ?? ""}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                  }
                  placeholder={t("notesPlaceholder")}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      decisionMutation.mutate({
                        id: app.id,
                        decision: "approved",
                        reviewNotes: notes[app.id] || t("defaultApproveNote"),
                      })
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t("approveBtn")}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      decisionMutation.mutate({
                        id: app.id,
                        decision: "rejected",
                        reviewNotes: notes[app.id] || t("defaultRejectNote"),
                      })
                    }
                  >
                    <XCircle className="h-4 w-4" />
                    {t("rejectBtn")}
                  </Button>
                </div>
              </div>
            ) : (
              app.reviewNotes && (
                <p className="rounded-2xl border border-[#b9cef0] bg-[#eaf0fa] p-3 text-xs text-[#13294e]">
                  <span className="font-bold">{t("decisionNoteLabel")}</span>
                  {app.reviewNotes}
                </p>
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
