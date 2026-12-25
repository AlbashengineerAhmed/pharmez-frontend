import type { CartItem, Coupon } from "@/types";

export interface CartCalculation {
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
  itemsCount: number;
  requiresPrescription: boolean;
}

export interface AddToCartDecision {
  allowed: boolean;
  requiresSwitchConfirmation: boolean;
  currentPharmacyName?: string;
}

/**
 * Enforces the MVP invariant that a customer cart and order belong to ONE pharmacy at a time.
 */
export function checkSinglePharmacyConstraint(
  existingItems: CartItem[],
  incomingPharmacyId: string
): AddToCartDecision {
  if (existingItems.length === 0) {
    return { allowed: true, requiresSwitchConfirmation: false };
  }

  const currentPharmacy = existingItems[0];
  if (currentPharmacy.pharmacyId === incomingPharmacyId) {
    return { allowed: true, requiresSwitchConfirmation: false };
  }

  return {
    allowed: false,
    requiresSwitchConfirmation: true,
    currentPharmacyName: currentPharmacy.pharmacyName,
  };
}

export function validateCouponForSubtotal(
  coupon: Coupon | null | undefined,
  subtotal: number
): { valid: boolean; reason?: string } {
  if (!coupon) {
    return { valid: false, reason: "Coupon code not found." };
  }
  if (!coupon.isActive) {
    return { valid: false, reason: "This coupon is currently inactive." };
  }
  if (new Date(coupon.expiresAt).getTime() < Date.now()) {
    return { valid: false, reason: "This coupon has expired." };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, reason: "This coupon has reached its usage limit." };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      reason: `Minimum order amount of ${coupon.minOrderAmount} EGP is required.`,
    };
  }
  return { valid: true };
}

export function calculateCartTotals(
  items: CartItem[],
  baseDeliveryFee: number,
  freeDeliveryThreshold: number,
  appliedCoupon?: Coupon | null
): CartCalculation {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const itemsCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const requiresPrescription = items.some((item) => item.requiresPrescription);

  let deliveryFee =
    items.length === 0 || subtotal >= freeDeliveryThreshold
      ? 0
      : baseDeliveryFee;

  let discountAmount = 0;

  if (appliedCoupon && items.length > 0) {
    const validation = validateCouponForSubtotal(appliedCoupon, subtotal);
    if (validation.valid) {
      if (appliedCoupon.discountType === "free_delivery") {
        deliveryFee = 0;
      } else if (appliedCoupon.discountType === "fixed") {
        discountAmount = Math.min(subtotal, appliedCoupon.discountValue);
      } else if (appliedCoupon.discountType === "percentage") {
        const rawDiscount = (subtotal * appliedCoupon.discountValue) / 100;
        discountAmount = appliedCoupon.maxDiscountAmount
          ? Math.min(rawDiscount, appliedCoupon.maxDiscountAmount)
          : rawDiscount;
      }
    }
  }

  const totalAmount = Math.max(0, subtotal + deliveryFee - discountAmount);

  return {
    subtotal: Number(subtotal.toFixed(2)),
    deliveryFee: Number(deliveryFee.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    totalAmount: Number(totalAmount.toFixed(2)),
    itemsCount,
    requiresPrescription,
  };
}
