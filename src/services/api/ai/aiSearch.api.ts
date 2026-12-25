import { apiClient, isMockApiMode } from "@/services/api-client";
import type { AiLanguage, AiMedicineSearchResult } from "@/types/ai.types";

export const aiSearchApi = {
  async searchMedicines(payload: {
    query: string;
    pharmacyId?: string;
    maxPrice?: number;
    language?: AiLanguage;
  }): Promise<{
    query: string;
    count: number;
    results: AiMedicineSearchResult[];
    disclaimer: string;
  }> {
    if (isMockApiMode()) {
      return {
        query: payload.query,
        count: 1,
        results: [
          {
            medicineId: "med_mock_1",
            sourceRecordId: "med_mock_1",
            name: "Panadol Extra 500mg",
            nameAr: "بنادول إكسترا 500 مجم",
            genericName: "Paracetamol + Caffeine",
            brand: "GSK",
            activeIngredients: ["Paracetamol", "Caffeine"],
            dosageForm: "Tablet",
            strength: "500mg",
            basePrice: 45,
            requiresPrescription: false,
            inStock: true,
            availablePharmacies: [
              {
                pharmacyId: "pharm_mock_1",
                pharmacyName: "El-Ezaby Pharmacy - Maadi",
                pharmacyNameAr: "صيدلية العزبي - المعادي",
                city: "Cairo",
                availableQuantity: 24,
                sellingPrice: 45,
                inventoryRecordId: "inv_mock_1",
              },
            ],
          },
        ],
        disclaimer:
          "Catalog search results reflect real inventory records only.",
      };
    }

    const res = await apiClient.post<{
      query: string;
      count: number;
      results: AiMedicineSearchResult[];
      disclaimer: string;
    }>("/ai/search/medicines", payload, { timeout: 90000 });
    return res.data;
  },
};
