import React from "react";
import { PharmacyShell } from "@/features/pharmacy-dashboard/components/PharmacyShell";

export default function PharmacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PharmacyShell>{children}</PharmacyShell>;
}
