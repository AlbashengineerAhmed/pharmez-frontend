import type { OrderStatus } from "@/types";

const CANCELLABLE_CUSTOMER_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "pending",
  "confirmed",
]);

const PHARMACY_NEXT_STATUS_MAP: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending: ["confirmed", "rejected"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready_for_pickup"],
};

const DELIVERY_NEXT_STATUS_MAP: Partial<Record<OrderStatus, OrderStatus[]>> = {
  ready_for_pickup: ["out_for_delivery"],
  out_for_delivery: ["delivered", "failed_delivery"],
};

export function canCustomerCancelOrder(status: OrderStatus): boolean {
  return CANCELLABLE_CUSTOMER_STATUSES.has(status);
}

export function getAllowedPharmacyTransitions(
  status: OrderStatus
): OrderStatus[] {
  return PHARMACY_NEXT_STATUS_MAP[status] ?? [];
}

export function getAllowedDeliveryTransitions(
  status: OrderStatus
): OrderStatus[] {
  return DELIVERY_NEXT_STATUS_MAP[status] ?? [];
}

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
];

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return (
    status === "delivered" ||
    status === "cancelled" ||
    status === "rejected" ||
    status === "failed_delivery"
  );
}
