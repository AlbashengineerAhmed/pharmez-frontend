"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { medicinesApi } from "@/services/api";
import { useAppLocale } from "@/providers/LocaleContext";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { WowReveal } from "@/components/shared/PharmezAnimations";

const CATEGORY_IMAGES: Record<string, string> = {
  "vitamins-supplements": "/assets/images/cat-vitamins.jpg",
  "skin-essentials": "/assets/images/cat-skincare.jpg",
  "cold-flu-care": "/assets/images/cat-coldflu.jpg",
  cardiology: "/assets/images/cat-cardio.jpg",
  "diabetes-care": "/assets/images/hero-showcase-1.jpg",
  pediatrics: "/assets/images/work-showcase.jpg",
};

export function CategoriesListView() {
  const { locale } = useAppLocale();
  const t = useTranslations("catalog");
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => medicinesApi.listCategories(),
  });

  return (
    <div className="mx-auto max-w-[1640px] space-y-8 px-4 py-4 sm:px-6 lg:px-10">
      <PharmezSubBanner
        title={t("categoriesTitle")}
        subtitle={t("categoriesSubtitle")}
        breadcrumbs={[{ label: t("homeBreadcrumb"), href: "/home" }, { label: t("categoriesBreadcrumb") }]}
      />

      {isLoading ? (
        <LoadingSkeleton variant="cards" count={6} />
      ) : (
        <div className="background-lemon br-30 p-6 sm:p-10">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat, idx) => {
              const photo =
                CATEGORY_IMAGES[cat.slug] ?? "/assets/images/hero-showcase-2.jpg";
              return (
                <WowReveal key={cat.id} animation="bounceIn" delayMs={idx * 70}>
                  <Link href={`/categories/${cat.slug}`} className="popular-box block">
                    <img
                      src={photo}
                      alt={locale === "ar" ? cat.nameAr : cat.name}
                      className="popular-img h-[320px] w-full object-cover"
                    />
                    <span className="absolute start-4 top-4 z-10 rounded-full bg-[#ffb000] px-3.5 py-1 text-xs font-bold text-[#111827] shadow-sm">
                      {t("productsCount", { count: cat.medicinesCount })}
                    </span>
                    <div className="popular-arrow-btn">
                      <ArrowRight className="h-5 w-5 rtl:rotate-180" />
                    </div>
                    <div className="category-content shadow-md">
                      <h6>{locale === "ar" ? cat.nameAr : cat.name}</h6>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                        {locale === "ar" ? cat.descriptionAr : cat.description}
                      </p>
                    </div>
                  </Link>
                </WowReveal>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
