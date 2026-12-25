import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapBanner, mapOffer } from "./mappers";
import type { HomepageBanner, Offer } from "@/types";

export const offersApi = {
  async listOffers(pharmacyId?: string): Promise<Offer[]> {
    return executeApiRequest(
      async () => {
        const params: Record<string, unknown> = {
          limit: 100,
          includeInactive: true,
        };
        if (pharmacyId) params.pharmacyId = pharmacyId;
        const { data } = await apiClient.get<unknown[]>("/offers", { params });
        return Array.isArray(data) ? data.map(mapOffer) : [];
      },
      async () => {
        const db = getMockDb();
        return pharmacyId
          ? db.offers.filter((o) => o.pharmacyId === pharmacyId)
          : db.offers;
      }
    );
  },

  async createOffer(payload: Omit<Offer, "id">): Promise<Offer> {
    return executeApiRequest(
      async () => {
        const dto: Record<string, unknown> = {
          title: payload.title,
          titleAr: payload.titleAr,
          description: payload.subtitle,
          discountPercentage: payload.discountPercent,
          startsAt: new Date().toISOString(),
          expiresAt: payload.validUntil,
        };
        if (payload.pharmacyId) dto.pharmacyId = payload.pharmacyId;
        const { data } = await apiClient.post<unknown>("/offers", dto);
        return mapOffer(data);
      },
      async () => {
        const db = getMockDb();
        const created: Offer = { ...payload, id: `off-${Date.now()}` };
        db.offers.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async toggleOffer(id: string): Promise<Offer> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<unknown>(`/offers/${id}/toggle`);
        return mapOffer(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.offers.findIndex((o) => o.id === id);
        if (idx < 0) throw { statusCode: 404, message: "Offer not found" };
        db.offers[idx] = { ...db.offers[idx], isActive: !db.offers[idx].isActive };
        saveMockDb(db);
        return db.offers[idx];
      }
    );
  },

  async deleteOffer(id: string): Promise<void> {
    return executeApiRequest(
      async () => {
        await apiClient.delete(`/offers/${id}`);
      },
      async () => {
        const db = getMockDb();
        db.offers = db.offers.filter((o) => o.id !== id);
        saveMockDb(db);
      }
    );
  },

  async listBanners(): Promise<HomepageBanner[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<{ banners?: unknown[] }>("/settings/public");
        return Array.isArray(data?.banners)
          ? data.banners.map((b, i) => mapBanner(b, i))
          : [];
      },
      async () => getMockDb().banners
    );
  },

  async saveBanner(banner: Omit<HomepageBanner, "id">): Promise<HomepageBanner> {
    return executeApiRequest(
      async () => {
        const { data: current } = await apiClient.get<{ banners?: unknown[] }>(
          "/settings"
        );
        const existingBanners = Array.isArray(current?.banners)
          ? current.banners
          : [];
        const newBanner = {
          id: `ban-${Date.now()}`,
          title: banner.title,
          titleAr: banner.titleAr,
          subtitle: banner.subtitle,
          imageUrl: "/assets/images/hero-showcase-2.jpg",
          href: banner.ctaHref || "/medicines",
          isActive: banner.isActive,
        };
        const { data: updated } = await apiClient.patch<{ banners?: unknown[] }>(
          "/settings",
          {
            banners: [newBanner, ...existingBanners],
          }
        );
        const saved = Array.isArray(updated?.banners)
          ? updated.banners[0]
          : newBanner;
        return mapBanner(saved, 0);
      },
      async () => {
        const db = getMockDb();
        const created: HomepageBanner = { ...banner, id: `ban-${Date.now()}` };
        db.banners.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },
};
