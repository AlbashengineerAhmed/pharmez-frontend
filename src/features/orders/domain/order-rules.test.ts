import { describe, expect, it } from "vitest";
import {
  canCustomerCancelOrder,
  getAllowedDeliveryTransitions,
  getAllowedPharmacyTransitions,
} from "./order-rules";

describe("order-rules domain", () => {
  it("only allows customer cancellation before preparation starts", () => {
    expect(canCustomerCancelOrder("pending")).toBe(true);
    expect(canCustomerCancelOrder("confirmed")).toBe(true);
    expect(canCustomerCancelOrder("preparing")).toBe(false);
    expect(canCustomerCancelOrder("out_for_delivery")).toBe(false);
    expect(canCustomerCancelOrder("delivered")).toBe(false);
  });

  it("enforces pharmacy and delivery step transitions", () => {
    expect(getAllowedPharmacyTransitions("pending")).toEqual([
      "confirmed",
      "rejected",
    ]);
    expect(getAllowedPharmacyTransitions("preparing")).toEqual([
      "ready_for_pickup",
    ]);
    expect(getAllowedDeliveryTransitions("ready_for_pickup")).toEqual([
      "out_for_delivery",
    ]);
    expect(getAllowedDeliveryTransitions("out_for_delivery")).toEqual([
      "delivered",
      "failed_delivery",
    ]);
  });
});
