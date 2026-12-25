import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import {
  mapOrder,
  mapOrderStatusToBackend,
  mapPaymentMethodToBackend,
} from "./mappers";
import type { Order, OrderItem, OrderStatus, PaymentMethod } from "@/types";
import { canCustomerCancelOrder } from "@/features/orders/domain/order-rules";

export interface CreateOrderPayload {
  customerId: string;
  customerName: string;
  customerPhone: string;
  pharmacyId: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  couponCode?: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  prescriptionId?: string;
  deliveryAddress: Order["deliveryAddress"];
}

const STATUS_LABELS: Record<OrderStatus, { en: string; ar: string }> = {
  pending: { en: "Order Placed", ar: "تم استلام الطلب" },
  confirmed: { en: "Confirmed by Pharmacy", ar: "تم التأكيد من الصيدلية" },
  preparing: { en: "Pharmacist Preparing", ar: "جاري التجهيز" },
  ready_for_pickup: { en: "Ready for Pickup", ar: "جاهز للاستلام" },
  out_for_delivery: { en: "Out for Delivery", ar: "جاري التوصيل" },
  delivered: { en: "Delivered", ar: "تم التوصيل" },
  cancelled: { en: "Cancelled", ar: "ملغي" },
  rejected: { en: "Rejected by Pharmacy", ar: "مرفوض من الصيدلية" },
  failed_delivery: { en: "Delivery Failed", ar: "فشل التوصيل" },
};

export const ordersApi = {
  async listOrders(params?: {
    customerId?: string;
    pharmacyId?: string;
    deliveryAgentId?: string;
    status?: OrderStatus | "all";
  }): Promise<Order[]> {
    return executeApiRequest(
      async () => {
        const query: Record<string, unknown> = { limit: 100 };
        if (params?.pharmacyId) query.pharmacyId = params.pharmacyId;
        if (params?.status && params.status !== "all") {
          query.status = mapOrderStatusToBackend(params.status);
        }
        const { data } = await apiClient.get<unknown[]>("/orders", {
          params: query,
        });
        return Array.isArray(data) ? data.map(mapOrder) : [];
      },
      async () => {
        const db = getMockDb();
        return db.orders.filter((o) => {
          const matchCustomer = !params?.customerId || o.customerId === params.customerId;
          const matchPharmacy = !params?.pharmacyId || o.pharmacyId === params.pharmacyId;
          const matchAgent =
            !params?.deliveryAgentId ||
            o.deliveryAgentId === params.deliveryAgentId ||
            o.status === "ready_for_pickup";
          const matchStatus =
            !params?.status || params.status === "all" || o.status === params.status;
          return matchCustomer && matchPharmacy && matchAgent && matchStatus;
        });
      }
    );
  },

  async getOrderById(id: string): Promise<Order> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown>(`/orders/${id}`);
        return mapOrder(data);
      },
      async () => {
        const db = getMockDb();
        const found = db.orders.find((o) => o.id === id || o.orderNumber === id);
        if (!found) throw { statusCode: 404, message: "Order not found" };
        return found;
      }
    );
  },

  async createOrder(payload: CreateOrderPayload): Promise<Order> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/orders", {
          deliveryAddress: {
            label: payload.deliveryAddress.label,
            governorate: payload.deliveryAddress.governorate,
            city: payload.deliveryAddress.city,
            street: payload.deliveryAddress.street,
            building: payload.deliveryAddress.building,
            phone: payload.customerPhone,
            notes: payload.deliveryAddress.notes,
          },
          paymentMethod: mapPaymentMethodToBackend(payload.paymentMethod),
          couponCode: payload.couponCode || undefined,
          prescriptionId: payload.prescriptionId || undefined,
        });
        const order = mapOrder(data);

        // Online payment intents initialize checkout & dev HMAC settlement cleanly
        if (payload.paymentMethod === "card" || payload.paymentMethod === "wallet") {
          await apiClient.post("/payments/checkout", {
            orderId: order.id,
            idempotencyKey: `chk-${order.id}-${Date.now()}`,
          });
          await apiClient.post(`/payments/${order.id}/dev-confirm`);
          return ordersApi.getOrderById(order.id);
        }

        return order;
      },
      async () => {
        const db = getMockDb();
        const pharmacy =
          db.pharmacies.find((p) => p.id === payload.pharmacyId) ?? db.pharmacies[0];
        const orderNumber = `PHZ-2026-${Math.floor(1050 + Math.random() * 8900)}`;
        const now = new Date().toISOString();

        const created: Order = {
          id: `ord-${Date.now()}`,
          orderNumber,
          customerId: payload.customerId,
          customerName: payload.customerName,
          customerPhone: payload.customerPhone,
          pharmacyId: pharmacy.id,
          pharmacyName: pharmacy.name,
          pharmacyNameAr: pharmacy.nameAr,
          pharmacyPhone: pharmacy.phone,
          pharmacyAddress: pharmacy.address,
          items: payload.items,
          subtotal: payload.subtotal,
          deliveryFee: payload.deliveryFee,
          discountAmount: payload.discountAmount,
          couponCode: payload.couponCode,
          totalAmount: payload.totalAmount,
          paymentMethod: payload.paymentMethod,
          paymentStatus: payload.paymentMethod === "cod" ? "pending" : "paid",
          status: "pending",
          deliveryAddress: payload.deliveryAddress,
          prescriptionId: payload.prescriptionId,
          timeline: [
            {
              status: "pending",
              label: STATUS_LABELS.pending.en,
              labelAr: STATUS_LABELS.pending.ar,
              timestamp: now,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(created);
        db.payments.unshift({
          id: `pay-${Date.now()}`,
          orderId: created.id,
          orderNumber: created.orderNumber,
          customerName: created.customerName,
          pharmacyName: created.pharmacyName,
          amount: created.totalAmount,
          refundedAmount: 0,
          method: created.paymentMethod,
          status: created.paymentStatus,
          gatewayRef:
            created.paymentMethod === "cod"
              ? `COD-${created.orderNumber.slice(-4)}`
              : `PAYMOB-${Math.floor(100000 + Math.random() * 899999)}`,
          createdAt: now,
        });
        db.cart = [];
        saveMockDb(db);
        return created;
      }
    );
  },

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    note?: string
  ): Promise<Order> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<unknown>(`/orders/${orderId}/status`, {
          status: mapOrderStatusToBackend(status),
          note,
        });
        return mapOrder(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.orders.findIndex((o) => o.id === orderId);
        if (idx < 0) throw { statusCode: 404, message: "Order not found" };
        const prev = db.orders[idx];
        const now = new Date().toISOString();

        const labels = STATUS_LABELS[status];
        const nextOrder: Order = {
          ...prev,
          status,
          updatedAt: now,
          paymentStatus:
            status === "delivered" && prev.paymentMethod === "cod"
              ? "paid"
              : prev.paymentStatus,
          cancellationReason:
            status === "cancelled" || status === "rejected" ? note : prev.cancellationReason,
          failedDeliveryReason: status === "failed_delivery" ? note : prev.failedDeliveryReason,
          deliveryAgentId:
            status === "out_for_delivery" && !prev.deliveryAgentId
              ? "usr-delivery-1"
              : prev.deliveryAgentId,
          deliveryAgentName:
            status === "out_for_delivery" && !prev.deliveryAgentName
              ? "Mostafa Hassan"
              : prev.deliveryAgentName,
          deliveryAgentPhone:
            status === "out_for_delivery" && !prev.deliveryAgentPhone
              ? "+20 106 554 7788"
              : prev.deliveryAgentPhone,
          timeline: [
            ...prev.timeline,
            {
              status,
              label: labels.en,
              labelAr: labels.ar,
              timestamp: now,
              note,
            },
          ],
        };

        db.orders[idx] = nextOrder;
        saveMockDb(db);
        return nextOrder;
      }
    );
  },

  async cancelOrder(orderId: string, reason: string): Promise<Order> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<unknown>(`/orders/${orderId}/cancel`, {
          reason,
        });
        return mapOrder(data);
      },
      async () => {
        const db = getMockDb();
        const found = db.orders.find((o) => o.id === orderId);
        if (!found) throw { statusCode: 404, message: "Order not found" };
        if (!canCustomerCancelOrder(found.status)) {
          throw {
            statusCode: 400,
            message: "Order can no longer be cancelled once preparation starts.",
          };
        }
        return ordersApi.updateOrderStatus(orderId, "cancelled", reason);
      }
    );
  },
};
