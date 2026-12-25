import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapBrand, mapCategory, mapMedicine } from "./mappers";
import type { Brand, Category, Medicine } from "@/types";

export interface MedicineFilterParams {
  search?: string;
  categorySlug?: string;
  brandId?: string;
  pharmacyId?: string;
  rxOnly?: "all" | "rx" | "otc";
  sort?: "featured" | "price_asc" | "price_desc" | "rating";
}

export const medicinesApi = {
  async listMedicines(params?: MedicineFilterParams): Promise<Medicine[]> {
    return executeApiRequest(
      async () => {
        const query: Record<string, unknown> = { limit: 100 };
        if (params?.search) query.search = params.search;
        if (params?.categorySlug && params.categorySlug !== "all") {
          query.categorySlug = params.categorySlug;
        }
        if (params?.brandId && params.brandId !== "all") {
          query.brandId = params.brandId;
        }
        if (params?.pharmacyId) query.pharmacyId = params.pharmacyId;
        if (params?.rxOnly && params.rxOnly !== "all") query.rxOnly = params.rxOnly;
        if (params?.sort) query.sort = params.sort;

        const { data } = await apiClient.get<unknown[]>("/medicines", {
          params: query,
        });
        return Array.isArray(data) ? data.map(mapMedicine) : [];
      },
      async () => {
        const db = getMockDb();
        let items = db.medicines.filter((med) => {
          const q = params?.search?.trim().toLowerCase();
          const matchSearch =
            !q ||
            med.name.toLowerCase().includes(q) ||
            med.nameAr.includes(params?.search ?? "") ||
            med.activeIngredient.toLowerCase().includes(q) ||
            med.genericName.toLowerCase().includes(q);
          const matchCat =
            !params?.categorySlug ||
            params.categorySlug === "all" ||
            med.categorySlug === params.categorySlug;
          const matchBrand =
            !params?.brandId ||
            params.brandId === "all" ||
            med.brandId === params.brandId;
          const matchPharmacy =
            !params?.pharmacyId ||
            med.pharmacyOffers.some((o) => o.pharmacyId === params.pharmacyId);
          const matchRx =
            !params?.rxOnly ||
            params.rxOnly === "all" ||
            (params.rxOnly === "rx" && med.requiresPrescription) ||
            (params.rxOnly === "otc" && !med.requiresPrescription);
          return matchSearch && matchCat && matchBrand && matchPharmacy && matchRx;
        });

        if (params?.sort === "price_asc") {
          items = [...items].sort((a, b) => a.basePrice - b.basePrice);
        } else if (params?.sort === "price_desc") {
          items = [...items].sort((a, b) => b.basePrice - a.basePrice);
        } else if (params?.sort === "rating") {
          items = [...items].sort((a, b) => b.rating - a.rating);
        } else {
          items = [...items].sort(
            (a, b) => Number(b.isFeatured) - Number(a.isFeatured)
          );
        }
        return items;
      }
    );
  },

  async getMedicineBySlug(slug: string): Promise<Medicine> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown>(`/medicines/${slug}`);
        return mapMedicine(data);
      },
      async () => {
        const db = getMockDb();
        const found = db.medicines.find((m) => m.slug === slug || m.id === slug);
        if (!found) throw { statusCode: 404, message: "Medicine not found" };
        return found;
      }
    );
  },

  async createMedicine(
    payload: Omit<Medicine, "id" | "slug" | "rating" | "reviewsCount" | "pharmacyOffers">
  ): Promise<Medicine> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/medicines", {
          name: payload.name,
          nameAr: payload.nameAr,
          genericName: payload.genericName || payload.name,
          activeIngredients: payload.activeIngredient
            ? payload.activeIngredient.split(",").map((s) => s.trim()).filter(Boolean)
            : [payload.name],
          categoryId: payload.categoryId,
          brandId: payload.brandId,
          dosageForm:
            payload.dosageForm === "Supplement" ? "Capsule" : payload.dosageForm,
          packSize: payload.packSize,
          description: payload.description,
          descriptionAr: payload.descriptionAr,
          requiresPrescription: payload.requiresPrescription,
          imageUrl: payload.imageUrl || undefined,
          basePrice: payload.basePrice,
        });
        return mapMedicine(data);
      },
      async () => {
        const db = getMockDb();
        const created: Medicine = {
          ...payload,
          id: `med-${Date.now()}`,
          slug: payload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          rating: 5,
          reviewsCount: 0,
          pharmacyOffers: [
            {
              pharmacyId: "ph-1",
              pharmacySlug: "maadi-green-care-pharmacy",
              pharmacyName: "Maadi Green Care Pharmacy",
              pharmacyNameAr: "صيدلية جرين كير المعادي",
              price: payload.basePrice,
              stockQuantity: 25,
              deliveryFee: 25,
              deliveryTimeMinutes: 25,
              rating: 4.9,
              isOpen: true,
            },
          ],
        };
        db.medicines.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async deleteMedicine(id: string): Promise<void> {
    return executeApiRequest(
      async () => {
        await apiClient.delete(`/medicines/${id}`);
      },
      async () => {
        const db = getMockDb();
        db.medicines = db.medicines.filter((m) => m.id !== id);
        saveMockDb(db);
      }
    );
  },

  async listCategories(): Promise<Category[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/categories", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapCategory) : [];
      },
      async () => getMockDb().categories
    );
  },

  async createCategory(
    payload: Omit<Category, "id" | "medicinesCount">
  ): Promise<Category> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/categories", {
          name: payload.name,
          nameAr: payload.nameAr,
          description: payload.description,
          descriptionAr: payload.descriptionAr,
        });
        return mapCategory(data);
      },
      async () => {
        const db = getMockDb();
        const created: Category = {
          ...payload,
          id: `cat-${Date.now()}`,
          medicinesCount: 0,
        };
        db.categories.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async listBrands(): Promise<Brand[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/brands", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapBrand) : [];
      },
      async () => getMockDb().brands
    );
  },

  async createBrand(payload: Omit<Brand, "id">): Promise<Brand> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/brands", {
          name: payload.name,
          nameAr: payload.nameAr,
          country: payload.country,
        });
        return mapBrand(data);
      },
      async () => {
        const db = getMockDb();
        const created: Brand = { ...payload, id: `br-${Date.now()}` };
        db.brands.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },
};
