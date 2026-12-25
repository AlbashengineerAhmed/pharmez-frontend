import { describe, expect, it } from "vitest";
import { canAccessPath } from "./auth-policy";

describe("auth-policy RBAC guards", () => {
  it("allows public customer paths without authentication", () => {
    expect(canAccessPath(null, "/home")).toEqual({ allowed: true });
    expect(canAccessPath(null, "/medicines")).toEqual({ allowed: true });
  });

  it("requires authentication on portal routes and enforces role checks", () => {
    expect(canAccessPath(null, "/pharmacy/dashboard")).toEqual({
      allowed: false,
      reason: "unauthenticated",
    });

    expect(canAccessPath("customer", "/admin/dashboard")).toEqual({
      allowed: false,
      reason: "forbidden",
    });

    expect(canAccessPath("pharmacy_owner", "/pharmacy/inventory")).toEqual({
      allowed: true,
    });

    expect(canAccessPath("delivery", "/delivery/orders")).toEqual({
      allowed: true,
    });

    expect(canAccessPath("admin", "/admin/privileges")).toEqual({
      allowed: true,
    });
  });
});
