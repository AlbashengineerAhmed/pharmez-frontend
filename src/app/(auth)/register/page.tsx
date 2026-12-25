"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

export default function RegisterPage() {
  const t = useTranslations("auth");

  return (
    <AuthShell
      title={t("registerTitle")}
      subtitle={t("registerSubtitle")}
      badge={t("registerBadge")}
      wide
      footer={
        <p className="text-center text-xs text-[#13294e]/65">
          {t("registerFooterPrefix")}{" "}
          <Link
            href="/login"
            className="font-bold text-[#2d5ea8] hover:text-[#1f4482] hover:underline"
          >
            {t("signInBtn")}
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
