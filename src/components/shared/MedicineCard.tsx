"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { toast } from "sonner";
import type { Medicine } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { useCartStore } from "@/stores/cart.store";
import { cartApi, usersApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth.store";
import { isMockApiMode } from "@/services/api-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { ProductArtwork } from "./ProductArtwork";
import { CurrencyDisplay } from "./CurrencyDisplay";
import { cn } from "@/utils/cn";

export function MedicineCard({
  medicine,
  preferredPharmacyId,
  className,
}: {
  medicine: Medicine;
  preferredPharmacyId?: string;
  className?: string;
}) {
  const { locale } = useAppLocale();
  const t = useTranslations("shared");
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const addItem = useCartStore((s) => s.addItem);

  const offer =
    medicine.pharmacyOffers.find((o) => o.pharmacyId === preferredPharmacyId) ??
    medicine.pharmacyOffers[0];

  const { data: favorites } = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: () => usersApi.getFavorites(),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const isFavorite = favorites?.medicineIds.includes(medicine.id) ?? false;

  const toggleFav = useMutation({
    mutationFn: () => {
      if (!user && !isMockApiMode()) {
        throw { message: t("signInToFavorite") };
      }
      return usersApi.toggleFavoriteMedicine(medicine.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast.success(isFavorite ? t("removedFavorite") : t("savedFavorite"));
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? t("signInFirst"));
    },
  });

  const handleAddToCart = async () => {
    if (!offer || offer.stockQuantity <= 0) {
      toast.error(t("outOfStockAtPharmacy"));
      return;
    }

    const result = addItem({
      id: `ci-${medicine.id}-${offer.pharmacyId}`,
      medicineId: medicine.id,
      medicineSlug: medicine.slug,
      medicineName: medicine.name,
      medicineNameAr: medicine.nameAr,
      packSize: medicine.packSize,
      requiresPrescription: medicine.requiresPrescription,
      unitPrice: offer.price,
      quantity: 1,
      maxStock: offer.stockQuantity,
      pharmacyId: offer.pharmacyId,
      pharmacyName: offer.pharmacyName,
      pharmacyNameAr: offer.pharmacyNameAr,
      imageTone: medicine.imageTone,
    });

    if (result.added) {
      await cartApi.syncCart(useCartStore.getState().items);
      toast.success(
        t("addedToCart", {
          name: locale === "ar" ? medicine.nameAr : medicine.name,
        })
      );
    }
  };

  return (
    <div className={cn("seller-box seller-box-interactive group", className)}>
      <div className="seller_image_box bg-[#efece4]/75">
        <Link href={`/medicines/${medicine.slug}`} className="block w-full">
          <ProductArtwork
            dosageForm={medicine.dosageForm}
            tone="transparent"
            className="product-visual h-52 w-full"
          />
        </Link>

        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant={medicine.requiresPrescription ? "warning" : "lemon"} className="shadow-xs">
            {medicine.requiresPrescription ? t("rx") : t("otc")}
          </Badge>
          {offer?.originalPrice && offer.originalPrice > offer.price && (
            <Badge variant="default" className="bg-[#2d5ea8] text-white shadow-xs">
              -{Math.round(((offer.originalPrice - offer.price) / offer.originalPrice) * 100)}%
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleFav.mutate()}
          className={cn(
            "absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#e2ddd0] bg-white/95 shadow-xs transition-all cursor-pointer hover:scale-110",
            isFavorite ? "text-rose-600" : "text-slate-700 hover:border-[#2d5ea8] hover:text-[#2d5ea8]"
          )}
          aria-label={t("toggleFavorite")}
        >
          <Heart className={cn("h-4 w-4", isFavorite && "fill-current")} />
        </button>
      </div>

      <div className="seller_box_content">
        <div className="mb-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="product-type inline-block text-xs font-bold uppercase tracking-wider text-[#2d5ea8]">
              {locale === "ar" ? medicine.categoryNameAr : medicine.categoryName}
            </span>
            <div className="product-rating inline-flex items-center gap-1 rounded-full bg-[#efece4] px-2 py-0.5 text-xs font-bold text-slate-900">
              <Star className="h-3 w-3 fill-[#ffb000] text-[#ffb000]" />
              <span>{medicine.rating.toFixed(1)}</span>
            </div>
          </div>

          <Link href={`/medicines/${medicine.slug}`} className="block">
            <h5 className="product-title line-clamp-1 text-base font-bold text-slate-900 transition-colors group-hover:text-[#2d5ea8]">
              {locale === "ar" ? medicine.nameAr : medicine.name}
            </h5>
          </Link>
          <p className="product-type line-clamp-1 text-xs text-slate-500">
            {medicine.packSize} •{" "}
            {offer
              ? locale === "ar"
                ? offer.pharmacyNameAr
                : offer.pharmacyName
              : medicine.brandName}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#efece4] pt-3.5">
          <CurrencyDisplay
            amount={offer?.price ?? medicine.basePrice}
            className="price-dollar"
          />
          <button
            type="button"
            onClick={handleAddToCart}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#2d5ea8] px-4 text-xs font-bold text-white shadow-xs transition-all duration-300 hover:bg-[#ffb000] hover:text-[#111827] cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {t("addToCart")}
          </button>
        </div>
      </div>
    </div>
  );
}
