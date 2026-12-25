"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FileText, Store } from "lucide-react";
import { toast } from "sonner";
import { pharmaciesApi, prescriptionsApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import {
  FileUploader,
  type UploadedFileMeta,
} from "@/components/shared/FileUploader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormField } from "@/components/shared/FormField";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/utils/date";

export function CustomerPrescriptionsView() {
  const { locale } = useAppLocale();
  const t = useTranslations("prescriptionsPage");
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [pharmacyId, setPharmacyId] = useState("");
  const [notes, setNotes] = useState("");
  const [uploadedFile, setUploadedFile] = useState<UploadedFileMeta | null>(null);

  const { data: pharmacies = [] } = useQuery({
    queryKey: ["pharmacies"],
    queryFn: () => pharmaciesApi.listPharmacies(),
  });

  const selectedPharmacyId = pharmacyId || pharmacies[0]?.id || "";

  const { data: prescriptions = [], isLoading } = useQuery({
    queryKey: ["prescriptions", user?.id],
    queryFn: () =>
      prescriptionsApi.listPrescriptions({
        customerId: user?.id ?? "usr-customer-1",
      }),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!uploadedFile) {
        throw { message: "Please attach your prescription photo or PDF first." };
      }
      if (!user && !isMockApiMode()) {
        throw { message: "Please sign in before uploading a prescription." };
      }
      const targetPhId = pharmacyId || pharmacies[0]?.id;
      if (!targetPhId) {
        throw { message: "Please select a pharmacy." };
      }
      return prescriptionsApi.uploadPrescription({
        customerId: user?.id ?? "usr-customer-1",
        customerName: user?.name ?? "Salma El-Masry",
        pharmacyId: targetPhId,
        file: uploadedFile.file,
        fileName: uploadedFile.fileName,
        fileType: uploadedFile.fileType,
        fileSizeKb: uploadedFile.fileSizeKb,
        previewUrl: uploadedFile.previewUrl,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: (rx) => {
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
      setUploadedFile(null);
      setNotes("");
      toast.success(t("sentToast", { code: rx.referenceCode }));
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? t("uploadFailed"));
    },
  });

  return (
    <div className="mx-auto max-w-[1640px] space-y-8 px-4 py-4 sm:px-6 lg:px-10">
      <PharmezSubBanner
        title={t("title")}
        subtitle={t("subtitle")}
        breadcrumbs={[{ label: t("homeBreadcrumb"), href: "/home" }, { label: t("prescriptionsBreadcrumb") }]}
      />

      <div className="mx-auto max-w-7xl grid gap-8 py-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              uploadMutation.mutate();
            }}
            className="space-y-5 rounded-[24px] border border-slate-200 bg-white p-6 shadow-xs"
          >
            <h2 className="text-lg font-bold text-black">
              {t("uploadTitle")}
            </h2>

            <FormField label={t("targetPharmacy")} required>
              <Select value={selectedPharmacyId} onValueChange={setPharmacyId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pharmacies.map((ph) => (
                    <SelectItem key={ph.id} value={ph.id}>
                      {locale === "ar" ? ph.nameAr : ph.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label={t("docLabel")} required>
              <FileUploader
                label={t("selectFileLabel")}
                value={uploadedFile}
                onChange={setUploadedFile}
              />
            </FormField>

            <FormField label={t("notesLabel")}>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("notesPlaceholder")}
              />
            </FormField>

            <Button
              type="submit"
              size="lg"
              disabled={uploadMutation.isPending || !uploadedFile}
              className="w-full"
            >
              {uploadMutation.isPending ? t("submitting") : t("submitBtn")}
            </Button>
          </form>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-xl font-bold text-black">
            {t("submittedTitle", { count: prescriptions.length })}
          </h2>

          {isLoading ? (
            <LoadingSkeleton variant="table" count={3} />
          ) : prescriptions.length === 0 ? (
            <EmptyState
              title={t("emptyTitle")}
              description={t("emptyDesc")}
            />
          ) : (
            prescriptions.map((rx) => (
              <div
                key={rx.id}
                className="rounded-[24px] border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2d5ea8]/12 text-[#2d5ea8]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {rx.referenceCode} • {rx.fileName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDateTime(rx.createdAt, locale)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={rx.status} />
                </div>

                <div className="flex items-center gap-2 text-xs font-semibold text-[#2d5ea8]">
                  <Store className="h-3.5 w-3.5" />
                  <Link href="/pharmacies" className="hover:underline">
                    {locale === "ar" ? rx.pharmacyNameAr : rx.pharmacyName}
                  </Link>
                </div>

                {rx.notes && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold">{t("patientNote")} </span>
                    {rx.notes}
                  </p>
                )}

                {rx.pharmacistNotes && (
                  <div className="rounded-2xl bg-[#efece4] p-3.5 text-xs text-slate-800">
                    <span className="font-bold text-[#2d5ea8]">{t("pharmacistReview")} </span>
                    {rx.pharmacistNotes}
                  </div>
                )}

                {!isMockApiMode() && (
                  <div className="pt-1">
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
                          toast.error(t("signedLinkError"));
                        }
                      }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {t("openSignedFile")}
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
