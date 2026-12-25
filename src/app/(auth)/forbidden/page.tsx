"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Home, ShieldAlert, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  const t = useTranslations("errorPages");

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#efece4] px-4 py-12 sm:px-6">
      {/* Subtle Ambient Brand Glows */}
      <div className="pointer-events-none absolute -top-32 start-1/4 h-80 w-80 rounded-full bg-rose-500/10 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-32 end-1/4 h-80 w-80 rounded-full bg-[#2d5ea8]/10 blur-[110px]" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        {/* Centered Brand Mark */}
        <div className="flex justify-center">
          <BrandLogo href="/home" />
        </div>

        {/* Main Card */}
        <div className="overflow-hidden rounded-[28px] border border-[#e2ddd0] bg-white shadow-[0_24px_60px_-24px_rgba(19,41,78,0.18)]">
          <div className="h-1.5 w-full bg-gradient-to-r from-rose-600 via-[#13294e] to-[#2d5ea8]" />

          <div className="p-8 text-center sm:p-10">
            {/* Icon Badge */}
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200 shadow-xs">
              <ShieldAlert className="h-7 w-7" />
            </div>

            {/* Status Pill */}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-rose-700">
              {t("forbiddenBadge")}
            </span>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#13294e]">
              {t("forbiddenTitle")}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#13294e]/70">
              {t("forbiddenDesc")}
            </p>

            {/* Helpful Security Note */}
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#e2ddd0] bg-[#f8f6f1] px-4 py-3 text-start">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2d5ea8]" />
              <p className="text-xs leading-relaxed text-[#13294e]/75">
                {t("forbiddenNote")}
              </p>
            </div>

            {/* Primary & Secondary Actions */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button
                asChild
                className="h-11 rounded-full bg-[#2d5ea8] px-6 font-semibold text-white shadow-sm hover:bg-[#1f4482]"
              >
                <Link href="/login">
                  {t("switchAccount")}
                  <ArrowRight className="ms-1.5 h-4 w-4 rtl:rotate-180" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-full border-[#e2ddd0] bg-white px-6 font-semibold text-[#13294e] hover:bg-[#f8f6f1]"
              >
                <Link href="/home">
                  <Home className="me-1.5 h-4 w-4" />
                  {t("returnHome")}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
