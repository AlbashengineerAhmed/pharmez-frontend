import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { useAuthStore } from "@/stores/auth.store";
import { mapCartResponse } from "./mappers";
import type { CartItem } from "@/types";

export const cartApi = {
  async getCart(): Promise<CartItem[]> {
    return executeApiRequest(
      async () => {
        if (!useAuthStore.getState().user) {
          return [];
        }
        const { data } = await apiClient.get<unknown>("/cart");
        return mapCartResponse(data);
      },
      async () => getMockDb().cart
    );
  },

  async syncCart(items: CartItem[]): Promise<CartItem[]> {
    return executeApiRequest(
      async () => {
        if (!useAuthStore.getState().user) {
          return items;
        }
        if (items.length === 0) {
          await apiClient.delete("/cart");
          return [];
        }
        const current = await cartApi.getCart();
        const currentPhId = current[0]?.pharmacyId;
        const incomingPhId = items[0].pharmacyId;

        if (currentPhId && currentPhId !== incomingPhId) {
          await apiClient.delete("/cart");
        } else {
          for (const cur of current) {
            if (!items.some((i) => i.medicineId === cur.medicineId)) {
              await apiClient.delete(`/cart/items/${cur.medicineId}`);
            }
          }
        }

        let latestRaw: unknown = null;
        for (let idx = 0; idx < items.length; idx++) {
          const item = items[idx];
          const existing =
            currentPhId === incomingPhId
              ? current.find((c) => c.medicineId === item.medicineId)
              : undefined;
          if (!existing) {
            const { data } = await apiClient.post<unknown>("/cart/items", {
              pharmacyId: item.pharmacyId,
              medicineId: item.medicineId,
              quantity: item.quantity,
              replacePharmacy: idx === 0,
            });
            latestRaw = data;
          } else if (existing.quantity !== item.quantity) {
            const { data } = await apiClient.patch<unknown>(
              `/cart/items/${item.medicineId}`,
              { quantity: item.quantity }
            );
            latestRaw = data;
          }
        }

        return latestRaw ? mapCartResponse(latestRaw) : items;
      },
      async () => {
        const db = getMockDb();
        db.cart = items;
        saveMockDb(db);
        return db.cart;
      }
    );
  },

  async setCoupon(couponCode?: string): Promise<void> {
    return executeApiRequest(
      async () => {
        if (!useAuthStore.getState().user) return;
        await apiClient.patch("/cart/coupon", { couponCode });
      },
      async () => {}
    );
  },

  async clearCart(): Promise<void> {
    return executeApiRequest(
      async () => {
        if (!useAuthStore.getState().user) return;
        await apiClient.delete("/cart");
      },
      async () => {
        const db = getMockDb();
        db.cart = [];
        saveMockDb(db);
      }
    );
  },
};
