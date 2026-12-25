"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations("errorPages");

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#efece4]/60 px-4">
      <div className="max-w-md rounded-[30px] border border-[#d8d2c3] bg-white p-10 text-center shadow-xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2d5ea8]/12 text-[#2d5ea8]">
          <FileQuestion className="h-7 w-7" />
        </div>
        <h1 className="text-4xl font-bold text-slate-900">404</h1>
        <h2 className="mt-2 text-lg font-bold text-slate-800">{t("notFoundTitle")}</h2>
        <p className="mt-2 text-sm text-slate-500">
          {t("notFoundDesc")}
        </p>
        <Button asChild className="mt-6">
          <Link href="/home">{t("backToPharmezHome")}</Link>
        </Button>
      </div>
    </div>
  );
}
