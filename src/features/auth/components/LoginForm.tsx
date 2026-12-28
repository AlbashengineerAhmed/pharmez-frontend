"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Stethoscope,
  Headphones,
  Store,
  Truck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { loginSchema, type LoginFormValues } from "../schemas/auth.schema";
import { authApi, cartApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useCartStore } from "@/stores/cart.store";
import { ROLE_DEFAULT_HOME } from "../domain/auth-policy";
import type { UserRole } from "@/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const LIVE_DEMO_CREDENTIALS: Record<
  UserRole | "support",
  { email: string; password: string }
> = {
  customer: { email: "customer@pharmez.eg", password: "PharmezPass123!" },
  pharmacy_owner: { email: "pharmacy@pharmez.eg", password: "PharmezPass123!" },
  pharmacy_staff: { email: "pharmacist@pharmez.eg", password: "PharmezPass123!" },
  admin: { email: "admin@pharmez.eg", password: "PharmezPass123!" },
  delivery: { email: "delivery@pharmez.eg", password: "PharmezPass123!" },
  support: { email: "support@pharmez.eg", password: "PharmezPass123!" },
};

export function LoginForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "customer@pharmez.eg",
      password: "PharmezPass123!",
      rememberMe: true,
    },
  });

  const rememberMe = watch("rememberMe");

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const { user } = await authApi.login(values);
      setUser(user);
      const guestCart = useCartStore.getState().items;
      if (guestCart.length > 0) {
        try {
          const synced = await cartApi.syncCart(guestCart);
          useCartStore.getState().setCartItems(synced);
        } catch {
          // Non-fatal if guest item differs from DB state
        }
      } else {
        try {
          const dbCart = await cartApi.getCart();
          useCartStore.getState().setCartItems(dbCart);
        } catch {
          // Ignore non-customer cart hydration failures
        }
      }
      toast.success(t("welcomeToast", { name: user.name }));
      router.push(ROLE_DEFAULT_HOME[user.role]);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ??
        t("loginErrorFallback");
      setServerError(msg);
      toast.error(msg);
    }
  };

  const handleQuickDemo = async (role: UserRole | "support") => {
    setServerError(null);
    if (isMockApiMode()) {
      const targetRole: UserRole = role === "support" ? "admin" : role;
      const { user } = await authApi.loginAsDemoRole(targetRole);
      setUser(user);
      toast.success(t("signedInToast", { name: user.name }));
      router.push(ROLE_DEFAULT_HOME[user.role]);
      return;
    }
    const creds = LIVE_DEMO_CREDENTIALS[role];
    setValue("email", creds.email, { shouldValidate: true });
    setValue("password", creds.password, { shouldValidate: true });
    await onSubmit({
      email: creds.email,
      password: creds.password,
      rememberMe: true,
    });
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
            role="alert"
          >
            {serverError}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs font-bold text-[#13294e]"
          >
            {t("emailLabel")}
          </label>
          <div className="relative" suppressHydrationWarning>
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]/60 rtl:right-3.5 rtl:left-auto" />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              data-lpignore="true"
              {...register("email")}
              className="h-11 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 ps-10 pe-4 text-sm text-[#13294e] placeholder:text-[#13294e]/40 focus-visible:border-[#2d5ea8] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2d5ea8]/15"
              placeholder="name@example.com"
            />
          </div>
          {errors.email && (
            <p className="text-xs font-medium text-rose-600">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-xs font-bold text-[#13294e]"
            >
              {t("passwordLabel")}
            </label>
            <Link
              href="/forgot-password"
              className="text-[11px] font-bold text-[#2d5ea8] hover:text-[#1f4482] hover:underline"
            >
              {t("forgotLink")}
            </Link>
          </div>
          <div className="relative" suppressHydrationWarning>
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]/60 rtl:right-3.5 rtl:left-auto" />
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              data-lpignore="true"
              {...register("password")}
              className="h-11 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 ps-10 pe-11 text-sm text-[#13294e] placeholder:text-[#13294e]/40 focus-visible:border-[#2d5ea8] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2d5ea8]/15"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#13294e]/50 transition-colors hover:text-[#2d5ea8] rtl:right-auto rtl:left-3"
              aria-label={showPassword ? t("hidePassword") : t("showPassword")}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="text-xs font-medium text-rose-600">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-0.5 text-xs">
          <label className="flex cursor-pointer items-center gap-2 text-[#13294e]/75">
            <Checkbox
              checked={Boolean(rememberMe)}
              onCheckedChange={(checked) => setValue("rememberMe", checked === true)}
              className="border-[#2d5ea8]/35 data-[state=checked]:border-[#2d5ea8] data-[state=checked]:bg-[#2d5ea8] data-[state=checked]:text-white"
            />
            <span className="font-medium">{t("rememberMe")}</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ffb000] text-sm font-bold text-[#13294e] shadow-md shadow-[#ffb000]/20 transition-all hover:bg-[#e59e00] disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t("signingIn")}</span>
            </>
          ) : (
            <>
              <span>{t("signInBtn")}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </>
          )}
        </button>
      </form>

      <div className="rounded-2xl border border-[#2d5ea8]/12 bg-[#efece4]/60 p-4">
        <p className="mb-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-[#13294e]/60">
          {t("demoQuickAccess")}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            className="border-[#2d5ea8]/15 bg-white text-xs font-semibold text-[#13294e] hover:border-[#2d5ea8]/35 hover:bg-[#2d5ea8]/5"
            onClick={() => handleQuickDemo("customer")}
          >
            <User className="h-3.5 w-3.5 text-[#2d5ea8]" />
            {t("roleCustomer")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            className="border-[#2d5ea8]/15 bg-white text-xs font-semibold text-[#13294e] hover:border-[#2d5ea8]/35 hover:bg-[#2d5ea8]/5"
            onClick={() => handleQuickDemo("pharmacy_owner")}
          >
            <Store className="h-3.5 w-3.5 text-[#2d5ea8]" />
            {t("rolePharmacy")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            className="border-[#2d5ea8]/15 bg-white text-xs font-semibold text-[#13294e] hover:border-[#2d5ea8]/35 hover:bg-[#2d5ea8]/5"
            onClick={() => handleQuickDemo("pharmacy_staff")}
          >
            <Stethoscope className="h-3.5 w-3.5 text-[#2d5ea8]" />
            {t("rolePharmacist")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            className="border-[#2d5ea8]/15 bg-white text-xs font-semibold text-[#13294e] hover:border-[#2d5ea8]/35 hover:bg-[#2d5ea8]/5"
            onClick={() => handleQuickDemo("admin")}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#2d5ea8]" />
            {t("roleAdmin")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            className="border-[#2d5ea8]/15 bg-white text-xs font-semibold text-[#13294e] hover:border-[#2d5ea8]/35 hover:bg-[#2d5ea8]/5"
            onClick={() => handleQuickDemo("delivery")}
          >
            <Truck className="h-3.5 w-3.5 text-[#2d5ea8]" />
            {t("roleDelivery")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            className="border-[#2d5ea8]/15 bg-white text-xs font-semibold text-[#13294e] hover:border-[#2d5ea8]/35 hover:bg-[#2d5ea8]/5"
            onClick={() => handleQuickDemo("support")}
          >
            <Headphones className="h-3.5 w-3.5 text-[#2d5ea8]" />
            {t("roleSupport")}
          </Button>
        </div>
      </div>
    </div>
  );
}
