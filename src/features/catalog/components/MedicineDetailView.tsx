"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { cartApi, medicinesApi, reviewsApi, usersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { useCartStore } from "@/stores/cart.store";
import { useAuthStore } from "@/stores/auth.store";
import { ProductArtwork } from "@/components/shared/ProductArtwork";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/utils/date";
import { cn } from "@/utils/cn";

export function MedicineDetailView({ slug }: { slug: string }) {
  const t = useTranslations("medicineDetail");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const addItem = useCartStore((s) => s.addItem);

  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const { data: medicine, isLoading } = useQuery({
    queryKey: ["medicine", slug],
    queryFn: () => medicinesApi.getMedicineBySlug(slug),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", "medicine", medicine?.id],
    queryFn: () =>
      reviewsApi.listReviews({ targetType: "medicine", targetId: medicine!.id }),
    enabled: Boolean(medicine?.id),
  });

  const { data: favorites } = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: () => usersApi.getFavorites(),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const toggleFav = useMutation({
    mutationFn: () => {
      if (!user && !isMockApiMode()) {
        throw { message: t("signInToFavorite") };
      }
      return usersApi.toggleFavoriteMedicine(medicine!.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast.success(t("updatedFavorites"));
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? t("signInFirst"));
    },
  });

  const submitReview = useMutation({
    mutationFn: () => {
      if (!user && !isMockApiMode()) {
        throw { message: t("signInToReview") };
      }
      return reviewsApi.createReview({
        targetType: "medicine",
        targetId: medicine!.id,
        targetName: medicine!.name,
        customerId: user?.id ?? "usr-customer-1",
        customerName: user?.name ?? t("customerFallback"),
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["reviews", "medicine", medicine?.id],
      });
      setReviewComment("");
      toast.success(t("reviewPublished"));
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { message?: string })?.message ?? t("reviewErrorFallback")
      );
    },
  });

  if (isLoading || !medicine) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingSkeleton variant="detail" />
      </div>
    );
  }

  const activeOffer =
    medicine.pharmacyOffers.find((o) => o.pharmacyId === selectedPharmacyId) ??
    medicine.pharmacyOffers[0];

  const isFavorite = favorites?.medicineIds.includes(medicine.id) ?? false;

  const handleAdd = async (offerToUse = activeOffer) => {
    if (!offerToUse || offerToUse.stockQuantity <= 0) {
      toast.error(t("outOfStockAtPharmacy"));
      return;
    }

    const result = addItem({
      id: `ci-${medicine.id}-${offerToUse.pharmacyId}`,
      medicineId: medicine.id,
      medicineSlug: medicine.slug,
      medicineName: medicine.name,
      medicineNameAr: medicine.nameAr,
      packSize: medicine.packSize,
      requiresPrescription: medicine.requiresPrescription,
      unitPrice: offerToUse.price,
      quantity,
      maxStock: offerToUse.stockQuantity,
      pharmacyId: offerToUse.pharmacyId,
      pharmacyName: offerToUse.pharmacyName,
      pharmacyNameAr: offerToUse.pharmacyNameAr,
      imageTone: medicine.imageTone,
    });

    if (result.added) {
      await cartApi.syncCart(useCartStore.getState().items);
      toast.success(t("addedToCart"));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/home" className="hover:text-[#2d5ea8]">{t("homeBreadcrumb")}</Link>
        <span>/</span>
        <Link href="/medicines" className="hover:text-[#2d5ea8]">{t("medicinesBreadcrumb")}</Link>
        <span>/</span>
        <span className="font-semibold text-slate-900">
          {locale === "ar" ? medicine.nameAr : medicine.name}
        </span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="rounded-[30px] border border-[#e2ddd0] bg-[#efece4] p-10">
            <ProductArtwork
              dosageForm={medicine.dosageForm}
              tone={medicine.imageTone}
              className="h-80 w-full"
            />
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={medicine.requiresPrescription ? "warning" : "default"}>
              {medicine.requiresPrescription
                ? t("rxRequiredBadge")
                : t("otcBadge")}
            </Badge>
            <Badge variant="secondary">{t(`dosageForm_${medicine.dosageForm}`)}</Badge>
            <Badge variant="outline">{medicine.packSize}</Badge>
          </div>

          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              {locale === "ar" ? medicine.nameAr : medicine.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {medicine.activeIngredient} • {medicine.brandName}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 text-[#ffb000]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    "h-4 w-4",
                    i < Math.round(medicine.rating) && "fill-current"
                  )}
                />
              ))}
              <span className="ms-1 text-sm font-bold text-slate-800">
                {medicine.rating.toFixed(1)}
              </span>
            </div>
            <span className="text-xs text-slate-500">
              {t("verifiedReviewsCount", { count: medicine.reviewsCount })}
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <CurrencyDisplay
              amount={activeOffer?.price ?? medicine.basePrice}
              className="text-3xl font-bold text-[#2d5ea8]"
            />
            {activeOffer?.originalPrice && (
              <CurrencyDisplay
                amount={activeOffer.originalPrice}
                className="text-base text-slate-400 line-through"
              />
            )}
          </div>

          <p className="text-sm leading-relaxed text-slate-600">
            {locale === "ar" ? medicine.descriptionAr : medicine.description}
          </p>

          {medicine.requiresPrescription && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-bold">{t("rxNoticeTitle")}</p>
                <p className="mt-0.5">
                  {t.rich("rxNoticeDesc", {
                    link: (chunks) => (
                      <Link href="/prescriptions" className="font-bold underline">
                        {chunks}
                      </Link>
                    ),
                  })}
                </p>
              </div>
            </div>
          )}

          {/* Quantity & Add to Cart */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="inline-flex items-center rounded-full border border-slate-300 bg-white px-2 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
                aria-label={t("decreaseQty")}
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    Math.min(activeOffer?.stockQuantity ?? 10, q + 1)
                  )
                }
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer"
                aria-label={t("increaseQty")}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button size="lg" onClick={() => handleAdd(activeOffer)}>
              <ShoppingBag className="h-4 w-4" />
              {t("addToCart")}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => toggleFav.mutate()}
            >
              <Heart
                className={cn("h-4 w-4", isFavorite && "fill-rose-600 text-rose-600")}
              />
              {isFavorite ? t("saved") : t("save")}
            </Button>
          </div>
        </div>
      </div>

      {/* PHARMACY-SPECIFIC MEDICINE PRICES COMPARISON */}
      <section className="rounded-[28px] border border-slate-200 bg-white p-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900">
            {t("compareTitle")}
          </h2>
          <p className="text-xs text-slate-500">
            {t("compareSubtitle")}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {medicine.pharmacyOffers.map((offer) => {
            const isSelected = activeOffer?.pharmacyId === offer.pharmacyId;
            return (
              <div
                key={offer.pharmacyId}
                onClick={() => setSelectedPharmacyId(offer.pharmacyId)}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 transition-all cursor-pointer",
                  isSelected
                    ? "border-[#2d5ea8] bg-[#eaf0fa]/70"
                    : "border-[#e2ddd0] hover:border-[#2d5ea8]/45"
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-[#2d5ea8]" />
                    <Link
                      href={`/pharmacies/${offer.pharmacySlug}`}
                      className="text-sm font-bold text-slate-900 hover:text-[#2d5ea8]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {locale === "ar" ? offer.pharmacyNameAr : offer.pharmacyName}
                    </Link>
                    {isSelected && (
                      <CheckCircle2 className="h-4 w-4 text-[#2d5ea8]" />
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {t("deliveryMinutes", { minutes: offer.deliveryTimeMinutes })}
                    </span>
                    <span>• {t("stockUnits", { count: offer.stockQuantity })}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <CurrencyDisplay
                    amount={offer.price}
                    className="text-lg font-bold text-slate-900"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAdd(offer);
                    }}
                  >
                    {t("orderHere")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CLINICAL TABS + REVIEWS */}
      <Tabs defaultValue="clinical" className="rounded-[28px] border border-slate-200 bg-white p-6">
        <TabsList>
          <TabsTrigger value="clinical">{t("tabClinical")}</TabsTrigger>
          <TabsTrigger value="warnings">{t("tabWarnings")}</TabsTrigger>
          <TabsTrigger value="reviews">{t("tabReviews", { count: reviews.length })}</TabsTrigger>
        </TabsList>

        <TabsContent value="clinical" className="space-y-3 pt-4 text-sm text-slate-600">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#efece4]/60 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">{t("genericName")}</p>
              <p className="mt-1 font-semibold text-slate-900">{medicine.genericName}</p>
            </div>
            <div className="rounded-2xl bg-[#efece4]/60 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">{t("activeIngredient")}</p>
              <p className="mt-1 font-semibold text-slate-900">{medicine.activeIngredient}</p>
            </div>
            <div className="rounded-2xl bg-[#efece4]/60 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">{t("sku")}</p>
              <p className="mt-1 font-semibold text-slate-900">{medicine.sku}</p>
            </div>
            <div className="rounded-2xl bg-[#efece4]/60 p-4">
              <p className="text-xs font-bold uppercase text-slate-500">{t("manufacturer")}</p>
              <p className="mt-1 font-semibold text-slate-900">{medicine.brandName}</p>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="warnings" className="space-y-4 pt-4 text-sm">
          <div className="rounded-2xl border border-[#b9cef0] bg-[#eaf0fa] p-4">
            <h4 className="font-bold text-[#13294e]">{t("recommendedUsage")}</h4>
            <p className="mt-1 text-[#1c3d72]">
              {locale === "ar"
                ? medicine.usageInstructionsAr
                : medicine.usageInstructions}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4">
            <h4 className="font-bold text-amber-900">{t("safetyWarnings")}</h4>
            <p className="mt-1 text-amber-800">
              {locale === "ar" ? medicine.warningsAr : medicine.warnings}
            </p>
          </div>
        </TabsContent>

        <TabsContent value="reviews" className="space-y-6 pt-4">
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">
                    {rev.customerName}
                  </span>
                  <span className="text-xs text-slate-400">
                    {formatDate(rev.createdAt, locale)}
                  </span>
                </div>
                <div className="my-1 flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-slate-600">{rev.comment}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!reviewComment.trim()) return;
              submitReview.mutate();
            }}
            className="space-y-3 rounded-2xl border border-slate-200 p-4"
          >
            <h4 className="text-sm font-bold text-slate-900">{t("writeReview")}</h4>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={t("rateStars", { count: star })}
                  onClick={() => setReviewRating(star)}
                  className="cursor-pointer"
                >
                  <Star
                    className={cn(
                      "h-5 w-5",
                      star <= reviewRating
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    )}
                  />
                </button>
              ))}
            </div>
            <Textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={t("reviewPlaceholder")}
            />
            <Button
              type="submit"
              size="sm"
              disabled={submitReview.isPending || !reviewComment.trim()}
            >
              {t("submitReview")}
            </Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
