"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileUp,
  Headset,
  HeartPulse,
  MapPin,
  MessageSquare,
  Pill,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
} from "lucide-react";
import { medicinesApi, pharmaciesApi } from "@/services/api";
import { useAppLocale } from "@/providers/LocaleContext";
import { usePreferencesStore } from "@/stores/preferences.store";
import { MedicineCard } from "@/components/shared/MedicineCard";
import { PharmacyCard } from "@/components/shared/PharmacyCard";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AnimatedCounter,
  WowReveal,
} from "@/components/shared/PharmezAnimations";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/utils/cn";

const LOCATIONS = [
  { gov: "Cairo", city: "Maadi" },
  { gov: "Cairo", city: "Zamalek" },
  { gov: "Cairo", city: "Nasr City" },
  { gov: "Giza", city: "Dokki" },
  { gov: "Alexandria", city: "Smouha" },
];

export function HomePageView() {
  const tHero = useTranslations("hero");
  const tHome = useTranslations("home");
  const tCommon = useTranslations("common");

  const testimonials = useMemo(
    () => [
      {
        name: tHome("testi1Name"),
        role: tHome("testi1Role"),
        initials: "JT",
        quote: tHome("testi1Quote"),
      },
      {
        name: tHome("testi2Name"),
        role: tHome("testi2Role"),
        initials: "OS",
        quote: tHome("testi2Quote"),
      },
      {
        name: tHome("testi3Name"),
        role: tHome("testi3Role"),
        initials: "SM",
        quote: tHome("testi3Quote"),
      },
      {
        name: tHome("testi4Name"),
        role: tHome("testi4Role"),
        initials: "KM",
        quote: tHome("testi4Quote"),
      },
    ],
    [tHome]
  );

  const blogArticles = useMemo(
    () => [
      {
        tag: tHome("blog1Tag"),
        readTime: tHome("blog1Read"),
        title: tHome("blog1Title"),
        excerpt: tHome("blog1Excerpt"),
        image: "/assets/images/cat-vitamins.jpg",
        href: "/categories/vitamins-supplements",
      },
      {
        tag: tHome("blog2Tag"),
        readTime: tHome("blog2Read"),
        title: tHome("blog2Title"),
        excerpt: tHome("blog2Excerpt"),
        image: "/assets/images/cat-skincare.jpg",
        href: "/categories/skin-essentials",
      },
      {
        tag: tHome("blog3Tag"),
        readTime: tHome("blog3Read"),
        title: tHome("blog3Title"),
        excerpt: tHome("blog3Excerpt"),
        image: "/assets/images/cat-coldflu.jpg",
        href: "/medicines",
      },
    ],
    [tHome]
  );
  const { locale } = useAppLocale();
  const selectedCity = usePreferencesStore((s) => s.selectedCity);
  const selectedGov = usePreferencesStore((s) => s.selectedGovernorate);
  const setLocation = usePreferencesStore((s) => s.setLocation);

  const [activeCategoryTab, setActiveCategoryTab] = useState("all");
  const [rxFilter, setRxFilter] = useState<"all" | "otc" | "rx">("all");
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data: medicines = [], isLoading: medsLoading } = useQuery({
    queryKey: ["medicines", "home"],
    queryFn: () => medicinesApi.listMedicines({ sort: "featured" }),
  });

  const { data: pharmacies = [], isLoading: phLoading } = useQuery({
    queryKey: ["pharmacies", "home"],
    queryFn: () => pharmaciesApi.listPharmacies(),
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTestimonialIdx((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [testimonials.length]);

  const heroTitleWords = tHero("title").split(" ");
  const heroTitleLead = heroTitleWords.slice(0, Math.max(1, heroTitleWords.length - 2)).join(" ");
  const heroTitleAccent = heroTitleWords.slice(Math.max(1, heroTitleWords.length - 2)).join(" ");

  const filteredMedicines = useMemo(() => {
    return medicines
      .filter((m) => (activeCategoryTab === "all" ? true : m.categorySlug === activeCategoryTab))
      .filter((m) => {
        if (rxFilter === "otc") return !m.requiresPrescription;
        if (rxFilter === "rx") return m.requiresPrescription;
        return true;
      })
      .slice(0, 8);
  }, [activeCategoryTab, medicines, rxFilter]);

  const sortedPharmacies = useMemo(() => {
    return [...pharmacies].sort((a, b) => {
      const aMatch = a.city.toLowerCase() === selectedCity.toLowerCase() ? 0 : 1;
      const bMatch = b.city.toLowerCase() === selectedCity.toLowerCase() ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.distanceKm - b.distanceKm;
    });
  }, [pharmacies, selectedCity]);

  const handleCopyCoupon = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => { });
    }
    setCopiedCode(code);
    toast.success(tHome("couponCopied", { code }));
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const currentTestimonial = testimonials[testimonialIdx];

  return (
    <div className="overflow-x-hidden">
      {/* 1. OPEN WARM-IVORY EDITORIAL & ROYAL BLUE STUDIO SHOWCASE HERO */}
      <section className="mx-auto max-w-[1440px] px-4 pt-8 pb-6 sm:px-6 lg:px-8 lg:pt-12">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Open Architectural Editorial Column (Sits Directly on #EFECE4 Canvas) */}
          <WowReveal animation="fadeInLeft" durationMs={650} className="space-y-7 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d2cbb9] bg-white px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#2d5ea8] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#ffb000]" />
              {tHero("trustedStore")}
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl font-extrabold leading-[1.04] tracking-tight text-[#13294e] sm:text-5xl lg:text-[62px]">
                {heroTitleLead}{" "}
                <span className="text-[#2d5ea8] underline decoration-[#ffb000] decoration-4 underline-offset-8">
                  {heroTitleAccent}
                </span>
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg">
                {tHero("subtitle")}
              </p>
            </div>

            {/* Clean Uncluttered Action Row */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/medicines"
                className="inline-flex h-13 items-center gap-2 rounded-full bg-[#2d5ea8] px-8 text-sm font-bold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#13294e]"
              >
                {tHero("ctaShop")}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
              <Link
                href="/prescriptions"
                className="inline-flex h-13 items-center gap-2 rounded-full bg-[#ffb000] px-7 text-sm font-extrabold text-[#111827] shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#e59e00]"
              >
                <FileUp className="h-4 w-4" />
                {tHero("ctaUploadRx")}
              </Link>
            </div>

            {/* Understated Architectural Hairline Meta Row */}
            <div className="flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#d8d2c3] pt-6 text-xs font-semibold text-slate-700">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#2d5ea8]" />
                <span className="text-slate-500">{tHero("selectLocation")}</span>
                <Select
                  value={`${selectedGov}|${selectedCity}`}
                  onValueChange={(val) => {
                    const [gov, city] = val.split("|");
                    setLocation(gov, city);
                  }}
                >
                  <SelectTrigger className="h-7 w-auto min-w-[120px] rounded-full border-[#d8d2c3] bg-white px-3 text-xs font-bold text-slate-900 shadow-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATIONS.map((loc) => (
                      <SelectItem
                        key={`${loc.gov}-${loc.city}`}
                        value={`${loc.gov}|${loc.city}`}
                      >
                        {loc.city}, {loc.gov}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-[#ffb000] text-[#ffb000]" />
                <span className="font-bold text-slate-900">4.9</span>
                <span className="text-slate-500">
                  (<AnimatedCounter target={4} durationMs={1000} />{tHome("patientsCountLabel")})
                </span>
              </div>
            </div>
          </WowReveal>

          {/* Right Sculptural #2D5EA8 Royal Blue Studio Poster (Echoing 60-30-10 Card Layout) */}
          <WowReveal animation="fadeInRight" durationMs={650} className="lg:col-span-6">
            <div className="relative flex flex-col justify-between overflow-hidden rounded-[32px] bg-[#1e4a8f] p-5 text-white shadow-[0_28px_65px_rgba(19,41,78,0.22)] sm:p-7">
              <div className="pointer-events-none absolute -end-20 -top-20 h-64 w-64 rounded-full bg-[#2d5ea8] blur-3xl" />

              {/* Clean Poster Micro Header */}
              <div className="relative z-10 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em] text-[#d5deed]">
                <span>{tHome("clinicalBadgeLeft")}</span>
                <span className="inline-flex items-center gap-1.5 text-[#ffb000]">
                  <span className="h-2 w-2 rounded-full bg-[#ffb000]" />
                  {tHome("authenticDispatch")}
                </span>
              </div>

              {/* Clean Sharp Centered Studio Artwork */}
              <div className="relative z-10 my-4 overflow-hidden rounded-2xl bg-[#19407c]">
                <img
                  src="/assets/images/hero-pharmez-studio.jpg"
                  alt="Pharmez Verified Prescription Kit, Capsule & Bottle"
                  className="h-[250px] w-full object-cover object-center sm:h-[310px]"
                />
                <span className="absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#13294e]/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ffb000]" />
                  {tHome("coldChainSealed")}
                </span>
                <span className="hidden sm:inline-flex absolute end-3 bottom-3 items-center gap-1.5 rounded-full border border-white/15 bg-[#13294e]/75 px-3 py-1 text-[11px] font-semibold text-[#efece4] backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ffb000]" />
                  {tHome("pharmacistChat247")}
                </span>
              </div>

              {/* Poster Bottom 3-Metric Spec Bar (Echoing 11 | 45 | 36 Dock) */}
              <div className="relative z-10 grid grid-cols-3 rounded-2xl border border-white/12 bg-[#13294e]/55 py-3.5 text-center backdrop-blur-md">
                <div>
                  <p className="text-lg font-extrabold text-[#ffb000] sm:text-xl">&lt; 10m</p>
                  <p className="text-[11px] text-[#d5deed]">{tHome("rxReviewLabel")}</p>
                </div>
                <div className="border-x border-white/12">
                  <p className="text-lg font-extrabold text-white sm:text-xl">25 min</p>
                  <p className="text-[11px] text-[#d5deed]">{tHome("expressLabel")}</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-[#ffb000] sm:text-xl">100%</p>
                  <p className="text-[11px] text-[#d5deed]">{tHome("licensedLabel")}</p>
                </div>
              </div>
            </div>
          </WowReveal>
        </div>
      </section>

      {/* 2. CARE PATHWAY LAUNCHER (Sitting Cleanly on #EFECE4 Warm Ivory Ground) */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/prescriptions",
              icon: FileUp,
              tag: tHome("pathwayPopularTag"),
              tagGold: true,
              title: tHome("pathwayUploadTitle"),
              desc: tHome("pathwayUploadDesc"),
            },
            {
              href: "/medicines",
              icon: Pill,
              tag: tHome("pathwayOtcTag"),
              tagGold: false,
              title: tHome("pathwayShopTitle"),
              desc: tHome("pathwayShopDesc"),
            },
            {
              href: "/pharmacies",
              icon: Store,
              tag: `${selectedCity}`,
              tagGold: false,
              title: tHome("pathwayCompareTitle"),
              desc: tHome("pathwayCompareDesc"),
            },
            {
              href: "/chats",
              icon: Headset,
              tag: tHome("pathwayOnlineTag"),
              tagGold: true,
              title: tHome("pathwayAskTitle"),
              desc: tHome("pathwayAskDesc"),
            },
          ].map((pathway) => {
            const Icon = pathway.icon;
            return (
              <Link
                key={pathway.href}
                href={pathway.href}
                className="group flex flex-col justify-between rounded-[24px] border border-[#d8d2c3] bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#2d5ea8] hover:shadow-xl"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2d5ea8]/10 text-[#2d5ea8] transition-colors group-hover:bg-[#2d5ea8] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        pathway.tagGold
                          ? "bg-[#ffb000] text-[#111827]"
                          : "bg-[#efece4] text-[#2d5ea8]"
                      )}
                    >
                      {pathway.tag}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 group-hover:text-[#2d5ea8]">
                      {pathway.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      {pathway.desc}
                    </p>
                  </div>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#2d5ea8]">
                  {tHome("openAction")}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. ASYMMETRIC CONDITION & CATEGORY BENTO */}
      <section className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <Badge className="bg-[#2d5ea8] text-white">
              {tHome("categoriesEyebrow")}
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {tHome("categoriesTitle")}
            </h2>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2d5ea8] hover:underline"
          >
            {tCommon("allCategories")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Featured Royal Blue Spotlight Card */}
          <Link
            href="/categories/cardiology"
            className="group relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-gradient-to-br from-[#13294e] via-[#1f4482] to-[#2d5ea8] p-7 text-white shadow-lg transition-transform duration-300 hover:-translate-y-1 lg:col-span-5"
          >
            <div className="relative z-10 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffb000] px-3 py-1 text-xs font-extrabold text-[#111827]">
                  <HeartPulse className="h-3.5 w-3.5" />
                  {tHome("cardiologyBadge")}
                </span>
                <span className="text-xs font-semibold text-[#d5deed]">
                  {tHome("cardiologyCount")}
                </span>
              </div>
              <h3 className="text-2xl font-extrabold leading-snug sm:text-3xl">
                {tHome("cardiologyTitle")}
              </h3>
              <p className="text-sm text-[#efece4]/90">
                {tHome("cardiologyDesc")}
              </p>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#efece4] px-5 py-2.5 text-xs font-bold text-[#13294e] transition-colors group-hover:bg-[#ffb000] group-hover:text-[#111827]">
                {tHome("exploreCardiology")}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </span>
              <img
                src="/assets/images/cat-cardio.jpg"
                alt="Cardiology Care"
                className="h-24 w-28 rounded-2xl border border-white/20 object-cover shadow-md transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          </Link>

          {/* Right Bento Category Grid */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {[
              {
                slug: "vitamins-supplements",
                title: "Vitamins & Immunity",
                titleAr: "الفيتامينات والمناعة",
                desc: tHome("catVitaminsDesc"),
                count: tHome("catVitaminsCount"),
                image: "/assets/images/cat-vitamins.jpg",
              },
              {
                slug: "skin-essentials",
                title: "Skin Essentials",
                titleAr: "العناية بالبشرة",
                desc: tHome("catSkinDesc"),
                count: tHome("catSkinCount"),
                image: "/assets/images/cat-skincare.jpg",
              },
              {
                slug: "cold-flu-care",
                title: "Cold & Flu Care",
                titleAr: "البرد والإنفلونزا",
                desc: tHome("catColdDesc"),
                count: tHome("catColdCount"),
                image: "/assets/images/cat-coldflu.jpg",
              },
            ].map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="group flex items-center gap-4 rounded-[24px] border border-[#d8d2c3] bg-white p-4 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#2d5ea8] hover:shadow-lg"
              >
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#efece4]">
                  <img
                    src={cat.image}
                    alt={locale === "ar" ? cat.titleAr : cat.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="inline-block rounded-full bg-[#efece4] px-2.5 py-0.5 text-[10px] font-bold text-[#2d5ea8]">
                    {cat.count}
                  </span>
                  <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-[#2d5ea8]">
                    {locale === "ar" ? cat.titleAr : cat.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-slate-500">{cat.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#2d5ea8] rtl:rotate-180" />
              </Link>
            ))}

            {/* Interactive View All Categories Card */}
            <Link
              href="/categories"
              className="group flex flex-col justify-between rounded-[24px] border border-[#f2d57c] bg-gradient-to-br from-[#fff7df] to-[#fce8af] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#13294e] px-3 py-1 text-[11px] font-bold text-[#ffb000]">
                  {tHome("allDepartmentsBadge")}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ffb000] text-[#111827] transition-transform group-hover:scale-110">
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </span>
              </div>
              <div className="pt-3">
                <h3 className="text-lg font-extrabold text-slate-900">
                  {tHome("allDepartmentsTitle")}
                </h3>
                <p className="text-xs text-slate-700">
                  {tHome("allDepartmentsDesc")}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 4. SMART CLINICAL MEDICINE CATALOG (Elevated Light Section Contrast on #EFECE4) */}
      <section className="border-y border-[#d8d2c3] bg-white/70 py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <Badge>{tHome("featuredEyebrow")}</Badge>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {tHome("featuredTitle")}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* OTC / Rx Pharmacy Safety Switch */}
              <div className="inline-flex items-center rounded-full border border-[#d8d2c3] bg-white p-1">
                {[
                  { id: "all" as const, label: tHome("filterAllTypes") },
                  { id: "otc" as const, label: tHome("filterOtcReady") },
                  { id: "rx" as const, label: tHome("filterRxOnly") },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRxFilter(opt.id)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer",
                      rxFilter === opt.id
                        ? "bg-[#ffb000] text-[#111827]"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#d8d2c3] bg-[#efece4] p-1">
                {[
                  { slug: "all", label: tHome("tabAll") },
                  { slug: "cardiology", label: tHome("tabCardiology") },
                  { slug: "cold-flu-care", label: tHome("tabColdFlu") },
                  { slug: "vitamins-supplements", label: tHome("tabVitamins") },
                  { slug: "skin-essentials", label: tHome("tabSkinCare") },
                ].map((tab) => {
                  const isActive = activeCategoryTab === tab.slug;
                  return (
                    <button
                      key={tab.slug}
                      type="button"
                      onClick={() => setActiveCategoryTab(tab.slug)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                        isActive
                          ? "bg-[#2d5ea8] text-white shadow-xs"
                          : "text-slate-700 hover:bg-white/80 hover:text-[#2d5ea8]"
                      )}
                    >
                      {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#ffb000]" />}
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {medsLoading ? (
            <LoadingSkeleton variant="cards" count={8} />
          ) : filteredMedicines.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d8d2c3] bg-[#efece4] p-10 text-center space-y-3">
              <p className="text-base font-bold text-slate-900">
                {tHome("noCatalogMatch")}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveCategoryTab("all");
                  setRxFilter("all");
                }}
              >
                {tHome("resetCatalogFilters")}
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredMedicines.map((med) => (
                <MedicineCard key={med.id} medicine={med} />
              ))}
            </div>
          )}

          <div className="mt-8 flex justify-center">
            <Button asChild size="lg">
              <Link href="/medicines">
                {tHome("browseFullCatalog", { count: medicines.length })}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 5. FULL-BLEED ROYAL BLUE PRESCRIPTION CONCIERGE SECTION (Capsule / Alto UX) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13294e] via-[#1e4685] to-[#2d5ea8] py-16 text-white">
        <div className="pointer-events-none absolute -end-24 top-0 h-80 w-80 rounded-full bg-[#ffb000]/14 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#ffb000]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {tHome("howItWorksEyebrow")}
              </span>

              <h2 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                {tHome("rxHeroLead")}{" "}
                <span className="text-[#ffb000]">{tHome("rxHeroAccent")}</span>
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-[#efece4]/90 sm:text-base">
                {tHome("howItWorksTitle")} — {tHome("rxHeroDesc")}
              </p>

              <div className="grid gap-3 sm:grid-cols-3 pt-1">
                {[
                  {
                    step: "01",
                    title: tHome("step1Title"),
                    desc: tHome("step1Desc"),
                  },
                  {
                    step: "02",
                    title: tHome("step2Title"),
                    desc: tHome("step2Desc"),
                  },
                  {
                    step: "03",
                    title: tHome("step3Title"),
                    desc: tHome("step3Desc"),
                  },
                ].map((s) => (
                  <div
                    key={s.step}
                    className="rounded-2xl border border-white/15 bg-[#102240]/45 p-4 backdrop-blur-xs"
                  >
                    <span className="text-xs font-extrabold text-[#ffb000]">
                      {tHome("stepPrefix")} {s.step}
                    </span>
                    <p className="mt-1 text-sm font-bold text-white">{s.title}</p>
                    <p className="mt-0.5 text-xs text-[#d5deed]">{s.desc}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/prescriptions"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#ffb000] px-7 text-sm font-extrabold text-[#111827] shadow-lg transition-all hover:bg-[#efece4]"
                >
                  <FileUp className="h-4 w-4" />
                  {tHome("uploadRxNow")}
                </Link>
                <Link
                  href="/chats"
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-white transition-all hover:bg-white hover:text-[#13294e]"
                >
                  <MessageSquare className="h-4 w-4" />
                  {tHome("chatWithPharmacist")}
                </Link>
              </div>
            </div>

            {/* Interactive Warm Ivory Prescription Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-[28px] border border-[#d8d2c3] bg-[#efece4] p-6 text-slate-900 shadow-2xl sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d8d2c3] pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2d5ea8] text-white">
                      <FileUp className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">
                        {tHome("conciergeTitle")}
                      </p>
                      <p className="text-xs text-slate-500">
                        {tHome("conciergeSubtitle")}
                      </p>
                    </div>
                  </div>
                  <Badge variant="lemon">{tHome("avgReviewBadge")}</Badge>
                </div>

                <Link
                  href="/prescriptions"
                  className="mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#2d5ea8]/40 bg-white px-6 py-8 text-center transition-colors hover:border-[#2d5ea8] hover:bg-[#eaf0fa]/40"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2d5ea8]/10 text-[#2d5ea8]">
                    <FileUp className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-extrabold text-slate-900">
                    {tHome("clickToUploadRx")}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {tHome("routeToPharmacyNear", { city: selectedCity })}
                  </p>
                </Link>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 border border-[#e2ddd0]">
                    <CheckCircle2 className="h-4 w-4 text-[#2d5ea8] shrink-0" />
                    <span>{tHome("batchGuarantee")}</span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 border border-[#e2ddd0]">
                    <Truck className="h-4 w-4 text-[#ffb000] shrink-0" />
                    <span>{tHome("codWalletReady")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. LOCALIZED NEARBY PHARMACIES WITH INTERACTIVE CITY FILTER */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <Badge className="bg-[#2d5ea8] text-white">
              <MapPin className="h-3 w-3" />
              {tHome("pharmaciesEyebrow")}
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {tHome("pharmaciesTitle")}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#d8d2c3] bg-white p-1">
              {LOCATIONS.map((loc) => {
                const active = loc.city === selectedCity;
                return (
                  <button
                    key={loc.city}
                    type="button"
                    onClick={() => setLocation(loc.gov, loc.city)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer",
                      active
                        ? "bg-[#2d5ea8] text-white"
                        : "text-slate-600 hover:text-[#2d5ea8]"
                    )}
                  >
                    {loc.city}
                  </button>
                );
              })}
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href="/pharmacies">{tHome("exploreAll")}</Link>
            </Button>
          </div>
        </div>

        {phLoading ? (
          <LoadingSkeleton variant="cards" count={4} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {sortedPharmacies.map((ph) => (
              <PharmacyCard key={ph.id} pharmacy={ph} />
            ))}
          </div>
        )}
      </section>

      {/* 7. 60-30-10 SAVINGS & ONE-CLICK COUPON BENTO */}
      <section className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {/* Card 1: Royal Blue 60% */}
          <div className="flex flex-col justify-between rounded-[26px] bg-gradient-to-br from-[#13294e] to-[#2d5ea8] p-7 text-white shadow-lg transition-transform duration-300 hover:-translate-y-1">
            <div className="space-y-3">
              <span className="inline-flex rounded-full bg-[#ffb000] px-3 py-1 text-xs font-extrabold text-[#111827]">
                {tHome("promo1Badge")}
              </span>
              <h3 className="text-2xl font-bold leading-snug">
                {tHome("promo1Title")}
              </h3>
              <p className="text-sm text-[#d5deed]">
                {tHome("promo1Desc")}
              </p>
            </div>
            <div className="pt-6">
              <Link
                href="/categories/pediatrics"
                className="inline-flex items-center gap-2 rounded-full bg-[#ffb000] px-5 py-2.5 text-xs font-extrabold text-[#111827] hover:bg-[#efece4]"
              >
                {tHome("promo1Cta")}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>

          {/* Card 2: Warm White / Ivory 30% */}
          <div className="flex flex-col justify-between rounded-[26px] border border-[#d8d2c3] bg-white p-7 shadow-xs transition-transform duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efece4] px-3 py-1 text-xs font-bold text-[#2d5ea8]">
                <Sparkles className="h-3.5 w-3.5 text-[#ffb000]" />
                {tHome("promo2Badge")}
              </span>
              <h3 className="text-2xl font-bold leading-snug text-slate-900">
                {tHome("promo2Title")}
              </h3>
              <p className="text-sm text-slate-600">
                {tHome("promo2Desc")}
              </p>
            </div>
            <div className="pt-6">
              <Link
                href="/categories/vitamins-supplements"
                className="inline-flex items-center gap-2 rounded-full bg-[#2d5ea8] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#ffb000] hover:text-[#111827]"
              >
                {tHome("promo2Cta")}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>

          {/* Card 3: Deep Navy + Amber Gold 10% Coupon Utility */}
          <div className="flex flex-col justify-between rounded-[26px] border border-[#f2d57c] bg-gradient-to-br from-[#fff7df] to-[#fce8af] p-7 text-slate-900 transition-transform duration-300 hover:-translate-y-1 hover:shadow-lg">
            <div className="space-y-3">
              <span className="inline-flex rounded-full bg-[#13294e] px-3 py-1 text-xs font-bold text-[#ffb000]">
                {tHome("promo3Badge")}
              </span>
              <h3 className="text-2xl font-bold leading-snug">
                {tHome("promo3Title")}
              </h3>
              <p className="text-sm text-slate-700">
                {tHome("promo3Desc")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-6">
              {["WELCOME10", "FREEDEL"].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleCopyCoupon(code)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#13294e]/25 bg-white px-4 py-2 text-xs font-extrabold text-[#13294e] shadow-2xs transition-colors hover:border-[#2d5ea8] hover:bg-[#2d5ea8] hover:text-white cursor-pointer"
                >
                  {copiedCode === code ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#ffb000]" />
                  )}
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. PATIENT TESTIMONIALS (Royal Blue #2D5EA8 Showcase) */}
      <section className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[32px] bg-[#2d5ea8] p-6 text-white shadow-xl sm:p-10 lg:p-14">
          <div className="pointer-events-none absolute -end-20 -bottom-24 h-80 w-80 rounded-full bg-[#ffb000]/16 blur-3xl" />

          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#ffb000]">
                  <Quote className="h-3.5 w-3.5" />
                  {tHome("voicesBadge")}
                </span>
                <div className="flex gap-1 text-[#ffb000]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
              </div>

              <blockquote className="min-h-[115px] text-xl font-medium leading-relaxed text-[#efece4] sm:text-2xl">
                “{currentTestimonial.quote}”
              </blockquote>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
                <div>
                  <p className="text-base font-bold text-white">
                    {currentTestimonial.name}
                  </p>
                  <p className="text-xs text-[#d5deed]">{currentTestimonial.role}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTestimonialIdx(
                        (prev) => (prev - 1 + testimonials.length) % testimonials.length
                      )
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-[#ffb000] hover:bg-[#ffb000] hover:text-[#111827] cursor-pointer"
                    aria-label={tHome("prevTestimonial")}
                  >
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setTestimonialIdx((prev) => (prev + 1) % testimonials.length)
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-[#ffb000] hover:bg-[#ffb000] hover:text-[#111827] cursor-pointer"
                    aria-label={tHome("nextTestimonial")}
                  >
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              {testimonials.map((item, idx) => {
                const active = idx === testimonialIdx;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setTestimonialIdx(idx)}
                    className={cn(
                      "flex items-center gap-3.5 rounded-2xl p-3.5 text-start transition-all cursor-pointer",
                      active
                        ? "bg-[#efece4] text-slate-900 shadow-lg"
                        : "border border-white/15 bg-white/8 text-white hover:bg-white/15"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-extrabold",
                        active
                          ? "bg-[#ffb000] text-[#111827]"
                          : "bg-white/15 text-[#ffb000]"
                      )}
                    >
                      {item.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{item.name}</p>
                      <p
                        className={cn(
                          "truncate text-xs",
                          active ? "text-slate-600" : "text-[#d5deed]"
                        )}
                      >
                        {item.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. HEALTH GUIDES & CLINICAL INSIGHTS */}
      <section className="mx-auto max-w-[1440px] px-4 pb-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <Badge className="bg-white text-[#2d5ea8] border border-[#d8d2c3]">
              {tHome("insightsBadge")}
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {tHome("insightsTitle")}
            </h2>
          </div>
          <Link
            href="/medicines"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2d5ea8] hover:underline"
          >
            {tHome("exploreCatalog")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {blogArticles.map((post) => (
            <Link
              key={post.title}
              href={post.href}
              className="group flex flex-col overflow-hidden rounded-[24px] border border-[#d8d2c3] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#2d5ea8] hover:shadow-xl"
            >
              <div className="relative h-52 overflow-hidden bg-[#efece4]">
                <img
                  src={post.image}
                  alt={post.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute start-4 top-4 rounded-full bg-[#efece4]/95 px-3 py-1 text-xs font-bold text-[#2d5ea8] shadow-xs">
                  {post.tag}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div className="space-y-2.5">
                  <span className="text-xs font-semibold text-slate-400">
                    {post.readTime}
                  </span>
                  <h3 className="text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#2d5ea8]">
                    {post.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {post.excerpt}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#2d5ea8]">
                  {tHome("readGuide")}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
