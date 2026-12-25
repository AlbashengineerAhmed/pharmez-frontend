"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/features/auth/components/AuthShell";
import { LoginForm } from "@/features/auth/components/LoginForm";

export default function LoginPage() {
  const t = useTranslations("auth");

  return (
    <AuthShell
      title={t("welcomeBack")}
      subtitle={t("loginSubtitle")}
      badge={t("loginBadge")}
      footer={
        <p className="text-center text-xs text-[#13294e]/65">
          {t("loginFooterPrefix")}{" "}
          <Link
            href="/register"
            className="font-bold text-[#2d5ea8] hover:text-[#1f4482] hover:underline"
          >
            {t("createFreeAccount")}
          </Link>
        </p>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
