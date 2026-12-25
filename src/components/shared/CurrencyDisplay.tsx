"use client";

import { usePreferencesStore } from "@/stores/preferences.store";
import { formatCurrency } from "@/utils/currency";

export function CurrencyDisplay({
  amount,
  className,
}: {
  amount: number;
  className?: string;
}) {
  const currency = usePreferencesStore((s) => s.currency);
  const locale = usePreferencesStore((s) => s.locale);
  return <span className={className}>{formatCurrency(amount, { currency, locale })}</span>;
}
