import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapPaymentTransaction } from "./mappers";
import type { PaymentTransaction } from "@/types";

export const paymentsApi = {
  async listPayments(): Promise<PaymentTransaction[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/payments", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapPaymentTransaction) : [];
      },
      async () => getMockDb().payments
    );
  },

  async issueRefund(
    paymentId: string,
    amount: number,
    reason: string
  ): Promise<PaymentTransaction> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>(
          `/payments/${paymentId}/refund`,
          { amount, reason }
        );
        return mapPaymentTransaction(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.payments.findIndex((p) => p.id === paymentId);
        if (idx < 0) throw { statusCode: 404, message: "Payment not found" };
        const prev = db.payments[idx];
        const totalRefunded = Math.min(prev.amount, prev.refundedAmount + amount);
        db.payments[idx] = {
          ...prev,
          refundedAmount: totalRefunded,
          status: totalRefunded >= prev.amount ? "refunded" : "partially_refunded",
        };
        db.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorName: "Tarek El-Gamal",
          actorRole: "admin",
          action: "ISSUE_REFUND",
          entityType: "PaymentTransaction",
          entityId: paymentId,
          summary: `Refunded ${amount} EGP for ${prev.orderNumber}: ${reason}`,
          ipAddress: "41.44.112.19",
          createdAt: new Date().toISOString(),
        });
        saveMockDb(db);
        return db.payments[idx];
      }
    );
  },
};
