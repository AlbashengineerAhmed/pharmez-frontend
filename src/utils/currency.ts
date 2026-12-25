export type SupportedCurrency = "EGP" | "USD" | "SAR";

const CURRENCY_RATES: Record<SupportedCurrency, number> = {
  EGP: 1,
  USD: 0.02,
  SAR: 0.075,
};

export function getDefaultCurrency(): SupportedCurrency {
  const configured = process.env.NEXT_PUBLIC_DEFAULT_CURRENCY;
  if (configured === "USD" || configured === "SAR" || configured === "EGP") {
    return configured;
  }
  return "EGP";
}

/**
 * Formats prices stored in base EGP into the active display currency with locale-aware formatting.
 */
export function formatCurrency(
  amountInEgp: number,
  options?: {
    currency?: SupportedCurrency;
    locale?: "en" | "ar";
  }
): string {
  const currency = options?.currency ?? getDefaultCurrency();
  const locale = options?.locale ?? "en";
  const converted = amountInEgp * (CURRENCY_RATES[currency] ?? 1);

  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(converted);
}
