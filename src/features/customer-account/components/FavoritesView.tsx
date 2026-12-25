"use client";

import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { medicinesApi, pharmaciesApi, usersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { MedicineCard } from "@/components/shared/MedicineCard";
import { PharmacyCard } from "@/components/shared/PharmacyCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function FavoritesView() {
  const t = useTranslations("favoritesPage");
  const user = useAuthStore((s) => s.user);
  const { data: favorites, isLoading: favLoading } = useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: () => usersApi.getFavorites(),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const { data: medicines = [] } = useQuery({
    queryKey: ["medicines"],
    queryFn: () => medicinesApi.listMedicines(),
  });

  const { data: pharmacies = [] } = useQuery({
    queryKey: ["pharmacies"],
    queryFn: () => pharmaciesApi.listPharmacies(),
  });

  const savedMedicines = medicines.filter((m) =>
    favorites?.medicineIds.includes(m.id)
  );
  const savedPharmacies = pharmacies.filter((p) =>
    favorites?.pharmacyIds.includes(p.id)
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("title")}
        subtitle={t("subtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("favoritesBreadcrumb") },
        ]}
      />

      {favLoading ? (
        <LoadingSkeleton variant="cards" count={4} />
      ) : (
        <Tabs defaultValue="medicines">
          <TabsList>
            <TabsTrigger value="medicines">
              {t("medicinesTab", { count: savedMedicines.length })}
            </TabsTrigger>
            <TabsTrigger value="pharmacies">
              {t("pharmaciesTab", { count: savedPharmacies.length })}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="medicines" className="pt-4">
            {savedMedicines.length === 0 ? (
              <EmptyState
                title={t("noMedicinesTitle")}
                description={t("noMedicinesDesc")}
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {savedMedicines.map((med) => (
                  <MedicineCard key={med.id} medicine={med} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="pharmacies" className="pt-4">
            {savedPharmacies.length === 0 ? (
              <EmptyState
                title={t("noPharmaciesTitle")}
                description={t("noPharmaciesDesc")}
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
                {savedPharmacies.map((ph) => (
                  <PharmacyCard key={ph.id} pharmacy={ph} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
