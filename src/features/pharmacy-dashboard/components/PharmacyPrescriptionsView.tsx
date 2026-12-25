"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, FileText, XCircle } from "lucide-react";
import { toast } from "sonner";
import { prescriptionsApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import type { Prescription } from "@/types";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/utils/date";

export function PharmacyPrescriptionsView() {
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? "";
  const queryClient = useQueryClient();
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  const { data: prescriptions = [], isLoading } = useQuery({
    queryKey: ["prescriptions", "pharmacy", pharmacyId],
    queryFn: () => prescriptionsApi.listPrescriptions({ pharmacyId }),
    enabled: Boolean(pharmacyId) || isMockApiMode(),
  });

  const reviewMutation = useMutation({
    mutationFn: ({
      id,
      status,
      pharmacistNotes,
    }: {
      id: string;
      status: "approved" | "rejected" | "dispensed";
      pharmacistNotes?: string;
    }) => prescriptionsApi.reviewPrescription(id, { status, pharmacistNotes }),
    onSuccess: (updated: Prescription) => {
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
      toast.success(`Prescription ${updated.referenceCode} marked ${updated.status}`);
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? "Failed to update prescription.");
    },
  });

  if (isLoading) return <LoadingSkeleton variant="table" count={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Prescription Review Queue
        </h2>
        <p className="text-sm text-slate-500">
          Verify uploaded patient prescriptions, check clinical dosage, and approve or reject with guidance.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {prescriptions.map((rx) => (
          <div
            key={rx.id}
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2d5ea8]/12 text-[#2d5ea8]">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {rx.referenceCode} • {rx.customerName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {rx.fileName} ({rx.fileSizeKb} KB) • {formatDateTime(rx.createdAt)}
                  </p>
                </div>
              </div>
              <StatusBadge status={rx.status} />
            </div>

            {rx.previewUrl && rx.fileType === "image" && (
              <img
                src={rx.previewUrl}
                alt={rx.fileName}
                className="max-h-56 w-full rounded-2xl border border-slate-200 object-contain bg-slate-50"
              />
            )}

            {!isMockApiMode() && (
              <div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      const signed = await prescriptionsApi.getSignedUrl(rx.id);
                      const apiOrigin =
                        process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1$/, "") ??
                        "http://localhost:4000";
                      const href = signed.url.startsWith("http")
                        ? signed.url
                        : `${apiOrigin}${signed.url}`;
                      window.open(href, "_blank", "noopener,noreferrer");
                    } catch {
                      toast.error("Unable to obtain signed prescription URL.");
                    }
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Inspect Uploaded Prescription
                </Button>
              </div>
            )}

            {rx.notes && (
              <p className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-700">
                <span className="font-bold">Patient Note: </span>
                {rx.notes}
              </p>
            )}

            {rx.status === "pending" ? (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <Textarea
                  value={notesMap[rx.id] ?? ""}
                  onChange={(e) =>
                    setNotesMap((prev) => ({ ...prev, [rx.id]: e.target.value }))
                  }
                  placeholder="Enter pharmacist verification notes or dosage instructions..."
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      reviewMutation.mutate({
                        id: rx.id,
                        status: "approved",
                        pharmacistNotes:
                          notesMap[rx.id] ||
                          "Verified prescription signature and dosage.",
                      })
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve Prescription
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      reviewMutation.mutate({
                        id: rx.id,
                        status: "rejected",
                        pharmacistNotes:
                          notesMap[rx.id] || "Prescription unclear or expired.",
                      })
                    }
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            ) : (
              rx.pharmacistNotes && (
                <div className="rounded-2xl border border-[#b9cef0] bg-[#eaf0fa] p-3 text-xs text-[#13294e]">
                  <span className="font-bold">Pharmacist Decision Note: </span>
                  {rx.pharmacistNotes}
                </div>
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
