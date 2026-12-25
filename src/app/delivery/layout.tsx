import React from "react";
import { DeliveryShell } from "@/features/delivery-dashboard/components/DeliveryShell";

export default function DeliveryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DeliveryShell>{children}</DeliveryShell>;
}
