"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { complaintsApi, pharmaciesApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import { FormField } from "@/components/shared/FormField";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/utils/date";

const complaintSchema = z.object({
  pharmacyId: z.string().min(1, "Select pharmacy."),
  orderNumber: z.string().optional(),
  subject: z.string().min(4, "Subject is required."),
  description: z.string().min(10, "Please describe the issue."),
  severity: z.enum(["low", "medium", "high"]),
});

type ComplaintValues = z.infer<typeof complaintSchema>;

export function ComplaintsView() {
  const t = useTranslations("complaintsPage");
  const { locale } = useAppLocale();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data: pharmacies = [] } = useQuery({
    queryKey: ["pharmacies"],
    queryFn: () => pharmaciesApi.listPharmacies(),
  });

  const { data: complaints = [] } = useQuery({
    queryKey: ["complaints", user?.id],
    queryFn: () => complaintsApi.listComplaints(user?.id ?? "usr-customer-1"),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ComplaintValues>({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      pharmacyId: "",
      orderNumber: "",
      subject: "",
      description: "",
      severity: "medium",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: ComplaintValues) => {
      if (!user && !isMockApiMode()) {
        throw new Error("Please sign in to submit a complaint.");
      }
      const ph = pharmacies.find((p) => p.id === values.pharmacyId) ?? pharmacies[0];
      return complaintsApi.createComplaint({
        customerId: user?.id ?? "usr-customer-1",
        customerName: user?.name ?? "Customer",
        pharmacyId: ph.id,
        pharmacyName: ph.name,
        orderNumber: values.orderNumber || undefined,
        subject: values.subject,
        description: values.description,
        severity: values.severity,
      });
    },
    onSuccess: (cmp) => {
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
      reset();
      toast.success(t("loggedToast", { code: cmp.referenceCode }));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("failedToast"));
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("title")}
        subtitle={t("subtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("profileBreadcrumb"), href: "/profile" },
          { label: t("complaintsBreadcrumb") },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">{t("submitTitle")}</h2>
          <FormField label={t("pharmacyLabel")} required error={errors.pharmacyId?.message}>
            <Select
              value={watch("pharmacyId")}
              onValueChange={(val) => setValue("pharmacyId", val)}
            >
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
          <FormField label={t("orderRefLabel")}>
            <Input {...register("orderNumber")} placeholder="PHZ-2026-1042" />
          </FormField>
          <FormField label={t("severityLabel")} required>
            <Select
              value={watch("severity")}
              onValueChange={(val) =>
                setValue("severity", val as ComplaintValues["severity"])
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">{t("severityLow")}</SelectItem>
                <SelectItem value="medium">{t("severityMedium")}</SelectItem>
                <SelectItem value="high">{t("severityHigh")}</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t("subjectLabel")} required error={errors.subject?.message}>
            <Input {...register("subject")} placeholder={t("subjectPlaceholder")} />
          </FormField>
          <FormField label={t("detailsLabel")} required error={errors.description?.message}>
            <Textarea {...register("description")} placeholder={t("detailsPlaceholder")} />
          </FormField>
          <Button type="submit" disabled={createMutation.isPending} className="w-full">
            {t("submitBtn")}
          </Button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          {complaints.map((c) => (
            <div
              key={c.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#2d5ea8]">
                  {c.referenceCode} • {c.pharmacyName}
                </span>
                <StatusBadge status={c.status} />
              </div>
              <h3 className="font-bold text-slate-900">{c.subject}</h3>
              <p className="text-sm text-slate-600">{c.description}</p>
              {c.resolutionNote && (
                <div className="rounded-2xl border border-[#2d5ea8]/25 bg-[#eaf0fa] p-3 text-xs text-[#13294e]">
                  <span className="font-bold">{t("resolutionLabel")} </span>
                  {c.resolutionNote}
                </div>
              )}
              <p className="text-[11px] text-slate-400">
                {formatDateTime(c.createdAt, locale)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
