"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ticketsApi } from "@/services/api";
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

const ticketSchema = z.object({
  category: z.enum(["order", "payment", "technical", "account"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  subject: z.string().min(4, "Subject is required."),
  description: z.string().min(10, "Please describe your question."),
});

type TicketValues = z.infer<typeof ticketSchema>;

export function TicketsView() {
  const t = useTranslations("ticketsPage");
  const { locale } = useAppLocale();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets", user?.id],
    queryFn: () => ticketsApi.listTickets(user?.id ?? "usr-customer-1"),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<TicketValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      category: "order",
      priority: "medium",
      subject: "",
      description: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: TicketValues) => {
      if (!user && !isMockApiMode()) {
        throw new Error("Please sign in to open a support ticket.");
      }
      return ticketsApi.createTicket({
        userId: user?.id ?? "usr-customer-1",
        userName: user?.name ?? "Customer",
        userRole: user?.role ?? "customer",
        ...values,
      });
    },
    onSuccess: (tkt) => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      reset();
      toast.success(t("openedToast", { num: tkt.ticketNumber }));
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
          { label: t("ticketsBreadcrumb") },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit((vals) => createMutation.mutate(vals))}
          className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-slate-900">{t("openTitle")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={t("categoryLabel")} required>
              <Select
                value={watch("category")}
                onValueChange={(v) => setValue("category", v as TicketValues["category"])}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="order">{t("catOrder")}</SelectItem>
                  <SelectItem value="payment">{t("catPayment")}</SelectItem>
                  <SelectItem value="technical">{t("catTechnical")}</SelectItem>
                  <SelectItem value="account">{t("catAccount")}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label={t("priorityLabel")} required>
              <Select
                value={watch("priority")}
                onValueChange={(v) => setValue("priority", v as TicketValues["priority"])}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">{t("prioLow")}</SelectItem>
                  <SelectItem value="medium">{t("prioMedium")}</SelectItem>
                  <SelectItem value="high">{t("prioHigh")}</SelectItem>
                  <SelectItem value="urgent">{t("prioUrgent")}</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>
          <FormField label={t("subjectLabel")} required error={errors.subject?.message}>
            <Input {...register("subject")} placeholder={t("subjectPlaceholder")} />
          </FormField>
          <FormField label={t("messageLabel")} required error={errors.description?.message}>
            <Textarea {...register("description")} placeholder={t("messagePlaceholder")} />
          </FormField>
          <Button type="submit" disabled={createMutation.isPending} className="w-full">
            {t("submitBtn")}
          </Button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          {tickets.map((tkt) => (
            <div
              key={tkt.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#2d5ea8]">
                  {tkt.ticketNumber} • {tkt.category.toUpperCase()}
                </span>
                <StatusBadge status={tkt.status} />
              </div>
              <h3 className="font-bold text-slate-900">{tkt.subject}</h3>
              <p className="text-sm text-slate-600">{tkt.description}</p>
              {tkt.replies.map((r, i) => (
                <div
                  key={i}
                  className="rounded-2xl bg-[#efece4] p-3 text-xs text-slate-800"
                >
                  <span className="font-bold text-[#2d5ea8]">{r.author}: </span>
                  {r.message}
                </div>
              ))}
              <p className="text-[11px] text-slate-400">
                {t("openedPrefix")} {formatDateTime(tkt.createdAt, locale)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
