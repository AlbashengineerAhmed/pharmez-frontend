"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  const t = useTranslations("auth");

  return (
    <AuthShell
      title={t("forgotTitle")}
      subtitle={t("forgotSubtitle")}
      badge={t("forgotBadge")}
      footer={
        <div className="flex items-center justify-center text-xs">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-bold text-[#2d5ea8] hover:text-[#1f4482] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
            {t("backToSignIn")}
          </Link>
        </div>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
