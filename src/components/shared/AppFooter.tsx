"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Clock,
  FileUp,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { BackToTopButton } from "./PharmezAnimations";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function AppFooter() {
  const [email, setEmail] = useState("");
  const t = useTranslations("footer");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success(t("subscribeSuccess"));
    setEmail("");
  };

  return (
    <>
      <BackToTopButton />

      <div className="mt-16">
        {/* 1. FULL-BLEED ROYAL BLUE PRE-FOOTER CARE BAND */}
        <section className="border-t border-[#204885] bg-[#2d5ea8] py-10 text-white">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
            <div className="space-y-1.5 max-w-2xl">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ffb000]">
                <ShieldCheck className="h-4 w-4" />
                {t("conciergeBadge")}
              </p>
              <h3 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {t("conciergeTitlePrefix")}{" "}
                <span className="text-[#ffb000]">{t("conciergeTitleHighlight")}</span>
              </h3>
              <p className="text-sm text-[#efece4]/90">
                {t("conciergeDesc")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/prescriptions"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ffb000] px-6 text-sm font-extrabold text-[#111827] shadow-md transition-colors hover:bg-[#efece4]"
              >
                <FileUp className="h-4 w-4" />
                {t("uploadPrescription")}
              </Link>
              <Link
                href="/chats"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-white transition-colors hover:bg-white hover:text-[#13294e]"
              >
                <MessageSquare className="h-4 w-4" />
                {t("chat247")}
              </Link>
            </div>
          </div>
        </section>

        {/* 2. FULL-BLEED ARCHITECTURAL ROYAL NAVY FOOTER */}
        <footer className="border-t border-white/10 bg-[#13294e] py-14 text-[#efece4]">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 pb-12 lg:grid-cols-12">
              {/* Brand, Compliance Mission & Inline Newsletter */}
              <div className="space-y-5 lg:col-span-4">
                <BrandLogo href="/home" inverted />
                <p className="max-w-sm text-sm leading-relaxed text-[#c6d4ea]">
                  {t("brandMission")}
                </p>

                <form
                  onSubmit={handleSubscribe}
                  className="flex max-w-sm items-center gap-1.5 rounded-full border border-white/15 bg-white/8 p-1.5 focus-within:border-[#ffb000]"
                >
                  <div className="flex flex-1" suppressHydrationWarning>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t("newsletterPlaceholder")}
                      data-lpignore="true"
                      data-1p-ignore="true"
                      data-bwignore="true"
                      autoComplete="off"
                      className="h-9 w-full bg-transparent px-4 text-xs font-medium text-white placeholder:text-[#9db3d8] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#ffb000] px-4 text-xs font-extrabold text-[#111827] transition-colors hover:bg-[#efece4] cursor-pointer"
                    aria-label={t("subscribe")}
                  >
                    <span>{t("subscribe")}</span>
                    <Send className="h-3 w-3 rtl:rotate-180" />
                  </button>
                </form>
              </div>

              {/* 4 Balanced Architectural Columns */}
              <div className="grid gap-8 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-4">
                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#ffb000]">
                    {t("colShopTitle")}
                  </h4>
                  <ul className="space-y-2.5 text-sm text-[#d5deed]">
                    {[
                      { href: "/medicines", label: t("allMedicines") },
                      { href: "/categories", label: t("healthCategories") },
                      { href: "/pharmacies", label: t("nearbyPharmacies") },
                      { href: "/search", label: t("searchCatalog") },
                      { href: "/favorites", label: t("savedFavorites") },
                    ].map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} className="transition-colors hover:text-[#ffb000]">
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#ffb000]">
                    {t("colServicesTitle")}
                  </h4>
                  <ul className="space-y-2.5 text-sm text-[#d5deed]">
                    {[
                      { href: "/prescriptions", label: t("uploadPrescription") },
                      { href: "/orders", label: t("trackMyOrders") },
                      { href: "/chats", label: t("pharmacistChat") },
                      { href: "/complaints", label: t("orderComplaints") },
                      { href: "/tickets", label: t("supportTickets") },
                    ].map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} className="transition-colors hover:text-[#ffb000]">
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#ffb000]">
                    {t("colPartnersTitle")}
                  </h4>
                  <ul className="space-y-2.5 text-sm text-[#d5deed]">
                    {[
                      { href: "/pharmacy/dashboard", label: t("pharmacyDashboard") },
                      { href: "/admin/dashboard", label: t("adminConsole") },
                      { href: "/delivery/dashboard", label: t("deliveryPortal") },
                      { href: "/login", label: t("signIn") },
                      { href: "/register", label: t("createAccount") },
                    ].map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} className="transition-colors hover:text-[#ffb000]">
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#ffb000]">
                    {t("colCareTitle")}
                  </h4>
                  <ul className="space-y-3 text-sm text-[#d5deed]">
                    <li className="flex items-start gap-2.5">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb000]" />
                      <span>{t("careLineLabel")}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb000]" />
                      <span>care@pharmez.eg</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb000]" />
                      <span>{t("addressValue")}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb000]" />
                      <span>{t("openExpress")}</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Bottom Architectural Status, Payments & Locale Utility Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-[#a8bcdb]">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  © {new Date().getFullYear()} {t("copyright")}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#efece4]">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {t("mohVerified")}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {["COD", "Visa / Mastercard", "Meeza"].map((method) => (
                  <span
                    key={method}
                    className="rounded-md border border-white/15 bg-white/8 px-2.5 py-1 text-[11px] font-bold text-[#efece4]"
                  >
                    {method}
                  </span>
                ))}
                <LanguageSwitcher className="h-8 border-0 bg-[#efece4] px-3 text-xs text-slate-900" />
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
