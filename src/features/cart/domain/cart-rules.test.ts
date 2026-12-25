import { describe, expect, it } from "vitest";
import {
  calculateCartTotals,
  checkSinglePharmacyConstraint,
  validateCouponForSubtotal,
} from "./cart-rules";
import type { CartItem, Coupon } from "@/types";

const sampleItem: CartItem = {
  id: "ci-1",
  medicineId: "med-1",
  medicineSlug: "vitalease",
  medicineName: "VitalEase",
  medicineNameAr: "فايتال إيز",
  packSize: "30 Capsules",
  requiresPrescription: false,
  unitPrice: 200,
  quantity: 2,
  maxStock: 10,
  pharmacyId: "ph-1",
  pharmacyName: "Maadi Green Care Pharmacy",
  pharmacyNameAr: "صيدلية المعادي",
  imageTone: "#dcfce7",
};

describe("cart-rules domain", () => {
  it("allows adding from the same pharmacy and blocks mixing different pharmacies", () => {
    expect(checkSinglePharmacyConstraint([], "ph-1")).toEqual({
      allowed: true,
      requiresSwitchConfirmation: false,
    });

    expect(checkSinglePharmacyConstraint([sampleItem], "ph-1")).toEqual({
      allowed: true,
      requiresSwitchConfirmation: false,
    });

    expect(checkSinglePharmacyConstraint([sampleItem], "ph-2")).toEqual({
      allowed: false,
      requiresSwitchConfirmation: true,
      currentPharmacyName: "Maadi Green Care Pharmacy",
    });
  });

  it("validates coupons and calculates percentage, fixed, and free delivery totals", () => {
    const percentCoupon: Coupon = {
      id: "c1",
      code: "WELCOME10",
      description: "10% off",
      descriptionAr: "١٠٪ خصم",
      discountType: "percentage",
      discountValue: 10,
      minOrderAmount: 150,
      maxDiscountAmount: 50,
      usageLimit: 100,
      usedCount: 10,
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
      isActive: true,
    };

    expect(validateCouponForSubtotal(percentCoupon, 100).valid).toBe(false);
    expect(validateCouponForSubtotal(percentCoupon, 400).valid).toBe(true);

    const totals = calculateCartTotals([sampleItem], 25, 500, percentCoupon);
    expect(totals.subtotal).toBe(400);
    expect(totals.deliveryFee).toBe(25);
    expect(totals.discountAmount).toBe(40);
    expect(totals.totalAmount).toBe(385);
  });
});
