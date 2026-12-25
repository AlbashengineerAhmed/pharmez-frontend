import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import enMessages from "../../../../messages/en.json";
import { useCartStore } from "@/stores/cart.store";
import { CartConflictModal } from "./CartConflictModal";
import { CartView } from "./CartView";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

function renderCartUi(ui: React.ReactNode) {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="en" messages={enMessages} timeZone="Africa/Cairo">
        {ui}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

describe("CartView & Single-Pharmacy CartConflictModal", () => {
  it("applies coupon and resolves cross-pharmacy conflict cleanly", async () => {
    const user = userEvent.setup();

    useCartStore.setState({
      items: [
        {
          id: "ci-1",
          medicineId: "med-1",
          medicineSlug: "vitalease",
          medicineName: "VitalEase Multivitamins",
          medicineNameAr: "فايتال إيز",
          packSize: "30 Capsules",
          requiresPrescription: false,
          unitPrice: 200,
          quantity: 1,
          maxStock: 10,
          pharmacyId: "ph-1",
          pharmacyName: "Maadi Green Care Pharmacy",
          pharmacyNameAr: "صيدلية المعادي",
          imageTone: "#dcfce7",
        },
      ],
      appliedCoupon: null,
      pendingConflict: null,
    });

    renderCartUi(
      <>
        <CartView />
        <CartConflictModal />
      </>
    );

    expect(screen.getByText(/Maadi Green Care Pharmacy/)).toBeInTheDocument();

    await user.type(
      screen.getByPlaceholderText(/Enter coupon code/i),
      "WELCOME10"
    );
    await user.click(screen.getByRole("button", { name: "Apply" }));

    await waitFor(() => {
      expect(screen.getByText(/WELCOME10 active/i)).toBeInTheDocument();
    });

    // Simulate adding from a second pharmacy
    act(() => {
      useCartStore.getState().addItem({
        id: "ci-2",
        medicineId: "med-4",
        medicineSlug: "dermaglow",
        medicineName: "DermaGlow Cream",
        medicineNameAr: "ديرما جلو",
        packSize: "100 ml",
        requiresPrescription: false,
        unitPrice: 310,
        quantity: 1,
        maxStock: 5,
        pharmacyId: "ph-2",
        pharmacyName: "Zamalek Wellness Pharmacy",
        pharmacyNameAr: "صيدلية الزمالك",
        imageTone: "#fef9c3",
      });
    });

    expect(await screen.findByText("Switch Pharmacy Cart?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Replace Cart & Add" }));

    await waitFor(() => {
      expect(useCartStore.getState().items).toHaveLength(1);
      expect(useCartStore.getState().items[0].pharmacyId).toBe("ph-2");
    });
  });
});
