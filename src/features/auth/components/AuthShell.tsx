"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAppLocale } from "@/providers/LocaleContext";
import {
  ArrowLeft,
  Clock,
  Lock,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

interface AuthShellProps {
  title: string;
  subtitle: string;
  badge?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}

export function AuthShell({
  title,
  subtitle,
  badge = "Secure Access",
  children,
  footer,
  wide = false,
}: AuthShellProps) {
  const { dir } = useAppLocale();
  const t = useTranslations("authShell");

  return (
    <div
      className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-12"
      dir={dir}
      suppressHydrationWarning
    >
      {/* Left 60% Royal Blue Showcase Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#13294e] via-[#1f4482] to-[#2d5ea8] p-10 text-white lg:col-span-6 lg:flex xl:p-14">
        {/* Ambient Gold & Light Blue Glows */}
        <div className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[#ffb000]/15 blur-[110px]" />
        <div className="pointer-events-none absolute -right-24 -bottom-28 h-96 w-96 rounded-full bg-[#efece4]/10 blur-[120px]" />

        {/* Top Brand Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2 backdrop-blur-md ring-1 ring-white/15">
            <BrandLogo href="/home" inverted />
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-[#efece4] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#ffb000]" />
            {t("networkBadge")}
          </span>
        </div>

        {/* Center Editorial Headline & Metric Cards */}
        <div className="relative z-10 my-auto space-y-8 py-10">
          <div className="space-y-4">
            <h2 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-white xl:text-4xl">
              {t("headlinePrefix")}{" "}
              <span className="text-[#ffb000]">
                {t("headlineHighlight")}
              </span>
            </h2>

            <p className="max-w-md text-sm leading-relaxed text-[#efece4]/80">
              {t("headlineDesc")}
            </p>
          </div>

          {/* Floating Frosted Metric Cards */}
          <div className="grid max-w-lg grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 shadow-xl backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#efece4]/70">
                  {t("verifiedNetworkLabel")}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ffb000]/20 text-[#ffb000] ring-1 ring-[#ffb000]/30">
                  <Store className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-white">240+</div>
              <div className="mt-0.5 text-[11px] font-medium text-[#efece4]/80">
                {t("verifiedNetworkDesc")}
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 shadow-xl backdrop-blur-xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#efece4]/70">
                  {t("clinicalSecurityLabel")}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-[#efece4] ring-1 ring-white/25">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-white">
                {t("clinicalSecurityValue")}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#efece4]/80">
                {t("clinicalSecurityDesc")}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust Strip */}
        <div className="relative z-10 flex flex-wrap items-center gap-6 border-t border-white/15 pt-5 text-xs font-medium text-[#efece4]/80">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#ffb000]" />
            <span>
              {t("pharmacistSupport")}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#ffb000]" />
            <span>
              {t("multiRolePortals")}
            </span>
          </div>
        </div>
      </div>

      {/* Right 30% Warm Ivory Workspace & Auth Form Card */}
      <div className="relative flex flex-col justify-between bg-[#efece4] px-4 py-6 text-[#13294e] sm:px-8 lg:col-span-6 lg:px-12 lg:py-8">
        {/* Top Utility Bar */}
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandLogo href="/home" />
          </div>
          <div className="ms-auto flex items-center gap-2.5">
            <Link
              href="/home"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2d5ea8]/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#13294e] shadow-sm transition-colors hover:border-[#2d5ea8]/40 hover:text-[#2d5ea8]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#2d5ea8] rtl:rotate-180" />
              <span>{t("backToStore")}</span>
            </Link>
            <LanguageSwitcher />
          </div>
        </div>

        {/* Centered Crisp Form Card */}
        <div className="my-auto flex justify-center py-6">
          <div
            className={`relative w-full overflow-hidden rounded-3xl border border-[#2d5ea8]/12 bg-white p-6 shadow-[0_24px_60px_rgba(19,41,78,0.09)] sm:p-8 ${wide ? "max-w-xl" : "max-w-md"
              }`}
          >
            {/* Top Amber Accent Hairline */}
            <div className="pointer-events-none absolute inset-x-10 top-0 h-[3px] rounded-b-full bg-gradient-to-r from-[#2d5ea8] via-[#ffb000] to-[#2d5ea8]" />

            <div className="mb-6 flex flex-col items-center space-y-2 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2d5ea8]/15 bg-[#2d5ea8]/5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#2d5ea8]">
                <Lock className="h-3 w-3 text-[#ffb000]" />
                {badge}
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#13294e]">
                {title}
              </h1>
              <p className="max-w-sm text-xs leading-relaxed text-[#13294e]/65">
                {subtitle}
              </p>
            </div>

            {children}

            {footer && (
              <div className="mt-6 border-t border-[#2d5ea8]/10 pt-4">
                {footer}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Copyright / Subtle Note */}
        <p className="text-center text-[11px] font-medium text-[#13294e]/50">
          {t("copyright")}
        </p>
      </div>
    </div>
  );
}
