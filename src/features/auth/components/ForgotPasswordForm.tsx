"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "../schemas/auth.schema";
import { authApi } from "@/services/api";
import { FormField } from "@/components/shared/FormField";
import { Input } from "@/components/ui/input";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    await authApi.forgotPassword({ email: values.email });
    setSentEmail(values.email);
    toast.success(t("resetSentToast"));
  };

  if (sentEmail) {
    return (
      <div className="rounded-2xl border border-[#2d5ea8]/20 bg-[#2d5ea8]/5 p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#2d5ea8]/10 text-[#2d5ea8]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="text-base font-extrabold text-[#13294e]">
          {t("checkInboxTitle")}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#13294e]/70">
          {t("checkInboxDesc")}{" "}
          <span className="font-bold text-[#13294e]">{sentEmail}</span>.
        </p>
        <Link
          href="/login"
          className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#2d5ea8] text-xs font-bold text-white transition-colors hover:bg-[#1f4482]"
        >
          <span>{t("returnToSignIn")}</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField
        label={t("registeredEmailLabel")}
        htmlFor="forgot-email"
        required
        error={errors.email?.message}
      >
        <div className="relative" suppressHydrationWarning>
          <Mail className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]/60" />
          <Input
            id="forgot-email"
            type="email"
            data-lpignore="true"
            {...register("email")}
            className="h-11 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 ps-10 pe-4 text-sm text-[#13294e] placeholder:text-[#13294e]/40 focus-visible:border-[#2d5ea8] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2d5ea8]/15"
            placeholder="name@example.com"
          />
        </div>
      </FormField>

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ffb000] text-sm font-bold text-[#13294e] shadow-md shadow-[#ffb000]/20 transition-all hover:bg-[#e59e00] disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t("sendingLink")}</span>
          </>
        ) : (
          <>
            <span>{t("sendResetLink")}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </>
        )}
      </button>
    </form>
  );
}
