import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapReview } from "./mappers";
import type { Review } from "@/types";

export const reviewsApi = {
  async listReviews(params?: {
    targetType?: "medicine" | "pharmacy";
    targetId?: string;
    moderationStatus?: string;
  }): Promise<Review[]> {
    return executeApiRequest(
      async () => {
        const query: Record<string, unknown> = { limit: 100 };
        if (params?.targetType === "pharmacy" && params.targetId) {
          query.pharmacyId = params.targetId;
        }
        if (params?.targetType === "medicine" && params.targetId) {
          query.medicineId = params.targetId;
        }
        if (params?.moderationStatus) {
          query.moderationStatus = params.moderationStatus;
        }
        const { data } = await apiClient.get<unknown[]>("/reviews", { params: query });
        return Array.isArray(data) ? data.map(mapReview) : [];
      },
      async () => {
        const db = getMockDb();
        return db.reviews.filter((r) => {
          const matchType = !params?.targetType || r.targetType === params.targetType;
          const matchTarget = !params?.targetId || r.targetId === params.targetId;
          return matchType && matchTarget;
        });
      }
    );
  },

  async createReview(
    payload: Omit<Review, "id" | "status" | "createdAt"> & { orderId?: string }
  ): Promise<Review> {
    return executeApiRequest(
      async () => {
        const dto: Record<string, unknown> = {
          rating: payload.rating,
          comment: payload.comment,
        };
        if (payload.orderId) dto.orderId = payload.orderId;
        if (payload.targetType === "pharmacy") dto.pharmacyId = payload.targetId;
        if (payload.targetType === "medicine") dto.medicineId = payload.targetId;
        const { data } = await apiClient.post<unknown>("/reviews", dto);
        return mapReview(data);
      },
      async () => {
        const db = getMockDb();
        const created: Review = {
          ...payload,
          id: `rev-${Date.now()}`,
          status: "published",
          createdAt: new Date().toISOString(),
        };
        db.reviews.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async replyToReview(reviewId: string, reply: string): Promise<Review> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<unknown>(`/reviews/${reviewId}/reply`, {
          reply,
        });
        return mapReview(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.reviews.findIndex((r) => r.id === reviewId);
        if (idx < 0) throw { statusCode: 404, message: "Review not found" };
        db.reviews[idx] = { ...db.reviews[idx], pharmacyReply: reply };
        saveMockDb(db);
        return db.reviews[idx];
      }
    );
  },

  async moderateReview(
    reviewId: string,
    status: Review["status"]
  ): Promise<Review> {
    return executeApiRequest(
      async () => {
        const moderationStatus = status === "published" ? "approved" : status;
        const { data } = await apiClient.patch<unknown>(
          `/reviews/${reviewId}/moderate`,
          { moderationStatus }
        );
        return mapReview(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.reviews.findIndex((r) => r.id === reviewId);
        if (idx < 0) throw { statusCode: 404, message: "Review not found" };
        db.reviews[idx] = { ...db.reviews[idx], status };
        saveMockDb(db);
        return db.reviews[idx];
      }
    );
  },
};
