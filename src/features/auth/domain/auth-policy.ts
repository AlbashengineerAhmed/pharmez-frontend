import type { UserRole } from "@/types";

export const ROLE_DEFAULT_HOME: Record<UserRole, string> = {
  customer: "/home",
  pharmacy_owner: "/pharmacy/dashboard",
  pharmacy_staff: "/pharmacy/dashboard",
  admin: "/admin/dashboard",
  delivery: "/delivery/dashboard",
};

export const PORTAL_ACCESS_RULES: {
  prefix: string;
  allowedRoles: UserRole[];
}[] = [
  {
    prefix: "/pharmacy",
    allowedRoles: ["pharmacy_owner", "pharmacy_staff", "admin"],
  },
  {
    prefix: "/admin",
    allowedRoles: ["admin"],
  },
  {
    prefix: "/delivery",
    allowedRoles: ["delivery", "admin"],
  },
];

export function canAccessPath(
  role: UserRole | null | undefined,
  pathname: string
): { allowed: boolean; reason?: "unauthenticated" | "forbidden" } {
  const matchedPortal = PORTAL_ACCESS_RULES.find((rule) =>
    pathname.startsWith(rule.prefix)
  );

  if (!matchedPortal) {
    return { allowed: true };
  }

  if (!role) {
    return { allowed: false, reason: "unauthenticated" };
  }

  if (!matchedPortal.allowedRoles.includes(role)) {
    return { allowed: false, reason: "forbidden" };
  }

  return { allowed: true };
}
