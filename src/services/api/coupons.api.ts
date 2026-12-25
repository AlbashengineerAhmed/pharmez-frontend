import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapCoupon } from "./mappers";
import type { Coupon } from "@/types";
import { validateCouponForSubtotal } from "@/features/cart/domain/cart-rules";

export const couponsApi = {
  async listCoupons(): Promise<Coupon[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/coupons", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapCoupon) : [];
      },
      async () => getMockDb().coupons
    );
  },

  async validateCoupon(
    code: string,
    subtotal: number,
    pharmacyId?: string
  ): Promise<Coupon> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/coupons/validate", {
          code: code.trim(),
          orderSubtotal: subtotal,
          pharmacyId,
        });
        return mapCoupon(data);
      },
      async () => {
        const db = getMockDb();
        const coupon = db.coupons.find(
          (c) => c.code.toUpperCase() === code.trim().toUpperCase()
        );
        const result = validateCouponForSubtotal(coupon, subtotal);
        if (!result.valid || !coupon) {
          throw { statusCode: 400, message: result.reason ?? "Invalid coupon." };
        }
        return coupon;
      }
    );
  },

  async createCoupon(payload: Omit<Coupon, "id" | "usedCount">): Promise<Coupon> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/coupons", {
          code: payload.code.trim().toUpperCase(),
          description: payload.description,
          descriptionAr: payload.descriptionAr,
          discountType: payload.discountType,
          discountValue: payload.discountValue,
          minOrderAmount: payload.minOrderAmount,
          maxDiscountAmount: payload.maxDiscountAmount,
          usageLimit: payload.usageLimit,
          perCustomerLimit: 5,
          startsAt: new Date().toISOString(),
          expiresAt: payload.expiresAt,
        });
        return mapCoupon(data);
      },
      async () => {
        const db = getMockDb();
        const created: Coupon = {
          ...payload,
          code: payload.code.toUpperCase(),
          id: `cpn-${Date.now()}`,
          usedCount: 0,
        };
        db.coupons.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async toggleCoupon(id: string): Promise<Coupon> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<unknown>(`/coupons/${id}/toggle`);
        return mapCoupon(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.coupons.findIndex((c) => c.id === id);
        if (idx < 0) throw { statusCode: 404, message: "Coupon not found" };
        db.coupons[idx] = { ...db.coupons[idx], isActive: !db.coupons[idx].isActive };
        saveMockDb(db);
        return db.coupons[idx];
      }
    );
  },

  async deleteCoupon(id: string): Promise<void> {
    return executeApiRequest(
      async () => {
        await apiClient.patch(`/coupons/${id}`, { isActive: false });
      },
      async () => {
        const db = getMockDb();
        db.coupons = db.coupons.filter((c) => c.id !== id);
        saveMockDb(db);
      }
    );
  },
};
