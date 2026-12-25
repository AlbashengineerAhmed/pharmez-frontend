"use client";

import { useTranslations } from "next-intl";
import { Badge, type BadgeProps } from "@/components/ui/badge";

const STATUS_VARIANT_MAP: Record<string, BadgeProps["variant"]> = {
  pending: "warning",
  confirmed: "info",
  preparing: "info",
  ready_for_pickup: "lemon",
  out_for_delivery: "info",
  delivered: "default",
  completed: "default",
  cancelled: "secondary",
  rejected: "destructive",
  failed_delivery: "destructive",
  approved: "default",
  dispensed: "default",
  active: "default",
  invited: "info",
  suspended: "destructive",
  paid: "default",
  failed: "destructive",
  refunded: "secondary",
  partially_refunded: "warning",
  published: "default",
  flagged: "warning",
  hidden: "secondary",
  open: "warning",
  investigating: "info",
  in_progress: "info",
  resolved: "default",
  escalated: "destructive",
  closed: "secondary",
};

export function StatusBadge({
  status,
  labelOverride,
}: {
  status: string;
  labelOverride?: string;
}) {
  const t = useTranslations("status");
  const normalized = status.toLowerCase();
  const variant = STATUS_VARIANT_MAP[normalized] ?? "secondary";
  const label =
    labelOverride ??
    (normalized in STATUS_VARIANT_MAP
      ? t(normalized as keyof typeof STATUS_VARIANT_MAP)
      : status.replaceAll("_", " "));

  return <Badge variant={variant}>{label}</Badge>;
}
