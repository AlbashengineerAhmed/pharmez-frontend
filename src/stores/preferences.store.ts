import { create } from "zustand";
import type { Locale } from "@/types";
import { getDefaultCurrency, type SupportedCurrency } from "@/utils/currency";

interface PreferencesState {
  locale: Locale;
  currency: SupportedCurrency;
  selectedGovernorate: string;
  selectedCity: string;
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: SupportedCurrency) => void;
  setLocation: (governorate: string, city: string) => void;
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  locale:
    process.env.NEXT_PUBLIC_DEFAULT_LOCALE === "ar" ? "ar" : "en",
  currency: getDefaultCurrency(),
  selectedGovernorate: "Cairo",
  selectedCity: "Maadi",
  setLocale: (locale) => set({ locale }),
  setCurrency: (currency) => set({ currency }),
  setLocation: (selectedGovernorate, selectedCity) =>
    set({ selectedGovernorate, selectedCity }),
}));
