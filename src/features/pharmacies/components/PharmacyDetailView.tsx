"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  Clock,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import {
  chatsApi,
  medicinesApi,
  pharmaciesApi,
  reviewsApi,
  usersApi,
} from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { useAuthStore } from "@/stores/auth.store";
import { MedicineCard } from "@/components/shared/MedicineCard";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { formatDate } from "@/utils/date";
import { cn } from "@/utils/cn";

export function PharmacyDetailView({ slug }: { slug: string }) {
  const t = useTranslations("pharmacyDetail");
  const { locale } = useAppLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const { data: pharmacy, isLoading } = useQuery({
    queryKey: ["pharmacy", slug],
    queryFn: () => pharmaciesApi.getPharmacyBySlug(slug),
  });

  const { data: medicines = [] } = useQuery({
    queryKey: ["medicines", "pharmacy", pharmacy?.id],
    queryFn: () => medicinesApi.listMedicines({ pharmacyId: pharmacy!.id }),
    enabled: Boolean(pharmacy?.id),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", "pharmacy", pharmacy?.id],
    queryFn: () =>
      reviewsApi.listReviews({ targetType: "pharmacy", targetId: pharmacy!.id }),
    enabled: Boolean(pharmacy?.id),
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
      return usersApi.toggleFavoritePharmacy(pharmacy!.id);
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
        targetType: "pharmacy",
        targetId: pharmacy!.id,
        targetName: pharmacy!.name,
        customerId: user?.id ?? "usr-customer-1",
        customerName: user?.name ?? t("customerFallback"),
        rating,
        comment: comment.trim(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["reviews", "pharmacy", pharmacy?.id],
      });
      setComment("");
      toast.success(t("reviewPublished"));
    },
    onError: (err: unknown) => {
      toast.error(
        (err as { message?: string })?.message ?? t("reviewErrorFallback")
      );
    },
  });

  const handleStartChat = async () => {
    if (!pharmacy) return;
    if (!user && !isMockApiMode()) {
      toast.error(t("signInToChat"));
      router.push("/login");
      return;
    }
    try {
      await chatsApi.startThread({
        customerId: user?.id ?? "usr-customer-1",
        customerName: user?.name ?? t("customerFallback"),
        pharmacyId: pharmacy.id,
      });
      router.push("/chats");
    } catch (err: unknown) {
      toast.error((err as { message?: string })?.message ?? t("unableToOpenChat"));
    }
  };

  if (isLoading || !pharmacy) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingSkeleton variant="detail" />
      </div>
    );
  }

  const isFav = favorites?.pharmacyIds.includes(pharmacy.id) ?? false;
  const pharmacyDisplayName =
    locale === "ar" ? pharmacy.nameAr : pharmacy.name;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="br-30 bg-gradient-to-br from-[#13294e] via-[#1f4482] to-[#2d5ea8] p-8 text-white shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={pharmacy.isOpen ? "lemon" : "secondary"}>
                {pharmacy.isOpen ? t("openNow") : t("closed")}
              </Badge>
              {pharmacy.isVerified && (
                <Badge variant="default" className="bg-white/20 text-white">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {t("licenseBadge", { license: pharmacy.licenseNumber })}
                </Badge>
              )}
              {pharmacy.codEnabled && (
                <Badge variant="default" className="bg-white/20 text-white">
                  {t("codSupported")}
                </Badge>
              )}
            </div>

            <h1 className="text-3xl font-bold sm:text-4xl">
              {pharmacyDisplayName}
            </h1>
            <p className="text-sm text-[#efece4]">
              {locale === "ar" ? pharmacy.descriptionAr : pharmacy.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#d5deed]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#ffb000]" />
                {locale === "ar" ? pharmacy.addressAr : pharmacy.address}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-[#ffb000]" />
                {pharmacy.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#ffb000]" />
                {t("etaMinutes", { minutes: pharmacy.deliveryTimeMinutes })} •{" "}
                {t("feePrefix")}{" "}
                <CurrencyDisplay amount={pharmacy.deliveryFee} className="font-bold text-white" />
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" onClick={handleStartChat}>
              <MessageSquare className="h-4 w-4" />
              {t("chatWithPharmacist")}
            </Button>
            <Button
              variant="outline"
              onClick={() => toggleFav.mutate()}
              className="border-white/40 bg-transparent text-white hover:bg-white hover:text-[#13294e]"
            >
              <Heart className={cn("h-4 w-4", isFav && "fill-rose-500 text-rose-500")} />
              {isFav ? t("favorited") : t("favorite")}
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white hover:text-[#13294e]"
            >
              <Link href="/complaints">{t("reportIssue")}</Link>
            </Button>
          </div>
        </div>
      </div>

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">
            {t("tabCatalog", { count: medicines.length })}
          </TabsTrigger>
          <TabsTrigger value="hours">{t("tabHours")}</TabsTrigger>
          <TabsTrigger value="reviews">
            {t("tabReviews", { count: reviews.length })}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="pt-4">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {medicines.map((med) => (
              <MedicineCard
                key={med.id}
                medicine={med}
                preferredPharmacyId={pharmacy.id}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="hours" className="pt-4">
          <div className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-2 lg:grid-cols-4">
            {pharmacy.workingHours.map((wh) => (
              <div
                key={wh.day}
                className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm"
              >
                <span className="font-bold capitalize text-slate-900">
                  {t(`day_${wh.day}`)}
                </span>
                <span className="text-slate-600">
                  {wh.isClosed ? t("closed") : `${wh.open} - ${wh.close}`}
                </span>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="reviews" className="space-y-6 pt-4">
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-3xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-900">{rev.customerName}</p>
                  <span className="text-xs text-slate-400">
                    {formatDate(rev.createdAt, locale)}
                  </span>
                </div>
                <div className="my-1.5 flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-slate-600">{rev.comment}</p>
                {rev.pharmacyReply && (
                  <div className="mt-3 rounded-2xl border border-[#b9cef0] bg-[#eaf0fa] p-3 text-xs text-[#13294e]">
                    <span className="font-bold">{t("pharmacyReplyPrefix")} </span>
                    {rev.pharmacyReply}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!comment.trim()) return;
              submitReview.mutate();
            }}
            className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6"
          >
            <h3 className="text-base font-bold text-slate-900">
              {t("ratePharmacy", { name: pharmacyDisplayName })}
            </h3>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={t("rateStars", { count: star })}
                  onClick={() => setRating(star)}
                  className="cursor-pointer"
                >
                  <Star
                    className={cn(
                      "h-5 w-5",
                      star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                    )}
                  />
                </button>
              ))}
            </div>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t("reviewPlaceholder")}
            />
            <Button type="submit" disabled={submitReview.isPending || !comment.trim()}>
              {t("submitReview")}
            </Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
