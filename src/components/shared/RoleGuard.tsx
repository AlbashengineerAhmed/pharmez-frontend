"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { canAccessPath } from "@/features/auth/domain/auth-policy";
import { LoadingSkeleton } from "./LoadingSkeleton";

export function RoleGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  const access = canAccessPath(user?.role, pathname);

  useEffect(() => {
    if (!isHydrated) return;
    if (!access.allowed) {
      if (access.reason === "unauthenticated") {
        router.replace("/unauthorized");
      } else {
        router.replace("/forbidden");
      }
    }
  }, [isHydrated, access.allowed, access.reason, router]);

  if (!isHydrated) {
    return (
      <div className="p-8">
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  if (!access.allowed) {
    return (
      <div className="p-8">
        <LoadingSkeleton variant="table" count={4} />
      </div>
    );
  }

  return <>{children}</>;
}
