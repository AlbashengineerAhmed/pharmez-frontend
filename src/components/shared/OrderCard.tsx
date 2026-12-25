"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRight, Store } from "lucide-react";
import type { Order } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { formatDateTime } from "@/utils/date";
import { StatusBadge } from "./StatusBadge";
import { CurrencyDisplay } from "./CurrencyDisplay";
import { Button } from "@/components/ui/button";

export function OrderCard({
  order,
  hrefPrefix = "/orders",
}: {
  order: Order;
  hrefPrefix?: string;
}) {
  const { locale } = useAppLocale();
  const t = useTranslations("shared");

  return (
    <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#2d5ea8] hover:shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efece4] pb-4">
        <div>
          <p className="text-xs font-semibold text-slate-400">
            {formatDateTime(order.createdAt, locale)}
          </p>
          <h3 className="text-base font-bold text-slate-900">{order.orderNumber}</h3>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="my-4 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#2d5ea8]">
          <Store className="h-4 w-4 shrink-0" />
          <span>{locale === "ar" ? order.pharmacyNameAr : order.pharmacyName}</span>
        </div>
        <p className="text-xs text-slate-500">
          {order.items
            .map(
              (item) =>
                `${item.quantity}x ${locale === "ar" ? item.medicineNameAr : item.medicineName
                }`
            )
            .join(", ")}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 pt-2">
        <div>
          <span className="text-xs text-slate-500">{t("totalLabel")} </span>
          <CurrencyDisplay
            amount={order.totalAmount}
            className="text-base font-bold text-slate-900"
          />
        </div>
        <Button asChild size="sm" variant="outline">
          <Link href={`${hrefPrefix}/${order.id}`}>
            {t("viewDetails")}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
