import { create } from "zustand";
import type { CartItem, Coupon } from "@/types";
import {
  calculateCartTotals,
  checkSinglePharmacyConstraint,
  type CartCalculation,
} from "@/features/cart/domain/cart-rules";

interface PendingConflictItem {
  item: CartItem;
  currentPharmacyName: string;
}

interface CartState {
  items: CartItem[];
  appliedCoupon: Coupon | null;
  pendingConflict: PendingConflictItem | null;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  setCartItems: (items: CartItem[]) => void;
  addItem: (item: CartItem) => { added: boolean; conflict: boolean };
  confirmReplaceCart: () => void;
  dismissConflict: () => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  applyCoupon: (coupon: Coupon | null) => void;
  clearCart: () => void;
  getTotals: () => CartCalculation;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  appliedCoupon: null,
  pendingConflict: null,
  deliveryFee: 25,
  freeDeliveryThreshold: 500,

  setCartItems: (items) => set({ items }),

  addItem: (incoming) => {
    const { items } = get();
    const check = checkSinglePharmacyConstraint(items, incoming.pharmacyId);
    if (!check.allowed) {
      set({
        pendingConflict: {
          item: incoming,
          currentPharmacyName: check.currentPharmacyName ?? "another pharmacy",
        },
      });
      return { added: false, conflict: true };
    }

    const existingIndex = items.findIndex(
      (i) => i.medicineId === incoming.medicineId && i.pharmacyId === incoming.pharmacyId
    );
    if (existingIndex >= 0) {
      const updated = items.map((item, idx) =>
        idx === existingIndex
          ? {
              ...item,
              quantity: Math.min(item.maxStock, item.quantity + incoming.quantity),
            }
          : item
      );
      set({ items: updated });
    } else {
      set({ items: [...items, incoming] });
    }
    return { added: true, conflict: false };
  },

  confirmReplaceCart: () => {
    const pending = get().pendingConflict;
    if (!pending) return;
    set({
      items: [pending.item],
      appliedCoupon: null,
      pendingConflict: null,
    });
  },

  dismissConflict: () => set({ pendingConflict: null }),

  updateQuantity: (itemId, quantity) => {
    if (quantity <= 0) {
      set({ items: get().items.filter((i) => i.id !== itemId) });
      return;
    }
    set({
      items: get().items.map((item) =>
        item.id === itemId
          ? { ...item, quantity: Math.min(item.maxStock, quantity) }
          : item
      ),
    });
  },

  removeItem: (itemId) =>
    set({ items: get().items.filter((i) => i.id !== itemId) }),

  applyCoupon: (appliedCoupon) => set({ appliedCoupon }),

  clearCart: () => set({ items: [], appliedCoupon: null, pendingConflict: null }),

  getTotals: () => {
    const { items, deliveryFee, freeDeliveryThreshold, appliedCoupon } = get();
    return calculateCartTotals(
      items,
      deliveryFee,
      freeDeliveryThreshold,
      appliedCoupon
    );
  },
}));
