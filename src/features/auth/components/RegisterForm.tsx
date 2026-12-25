"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2, Lock, Mail, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { registerSchema, type RegisterFormValues } from "../schemas/auth.schema";
import { authApi } from "@/services/api";
import { useAuthStore } from "@/stores/auth.store";
import { ROLE_DEFAULT_HOME } from "../domain/auth-policy";
import { FormField } from "@/components/shared/FormField";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function RegisterForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "+20 ",
      role: "customer",
      password: "",
      confirmPassword: "",
      acceptTerms: true,
    },
  });

  const role = watch("role");
  const acceptTerms = watch("acceptTerms");

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const { user } = await authApi.register({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        role: values.role,
      });
      setUser(user);
      toast.success(t("accountCreatedToast"));
      router.push(ROLE_DEFAULT_HOME[user.role]);
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ?? t("registerErrorFallback");
      setServerError(msg);
      toast.error(msg);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError && (
        <div
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
          role="alert"
        >
          {serverError}
        </div>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          label={t("fullNameLabel")}
          htmlFor="reg-name"
          required
          error={errors.name?.message}
        >
          <div className="relative" suppressHydrationWarning>
            <User className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]/60" />
            <Input
              id="reg-name"
              data-lpignore="true"
              {...register("name")}
              className="h-10 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 ps-10 pe-3 text-sm text-[#13294e] placeholder:text-[#13294e]/40 focus-visible:border-[#2d5ea8] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2d5ea8]/15"
              placeholder={t("fullNamePlaceholder")}
            />
          </div>
        </FormField>

        <FormField
          label={t("phoneLabel")}
          htmlFor="reg-phone"
          required
          error={errors.phone?.message}
        >
          <div className="relative" suppressHydrationWarning>
            <Phone className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]/60" />
            <Input
              id="reg-phone"
              data-lpignore="true"
              {...register("phone")}
              className="h-10 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 ps-10 pe-3 text-sm text-[#13294e] placeholder:text-[#13294e]/40 focus-visible:border-[#2d5ea8] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2d5ea8]/15"
              placeholder="+20 100 123 4567"
            />
          </div>
        </FormField>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          label={t("emailLabel")}
          htmlFor="reg-email"
          required
          error={errors.email?.message}
        >
          <div className="relative" suppressHydrationWarning>
            <Mail className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]/60" />
            <Input
              id="reg-email"
              type="email"
              data-lpignore="true"
              {...register("email")}
              className="h-10 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 ps-10 pe-3 text-sm text-[#13294e] placeholder:text-[#13294e]/40 focus-visible:border-[#2d5ea8] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2d5ea8]/15"
              placeholder="name@example.com"
            />
          </div>
        </FormField>

        <FormField
          label={t("accountRoleLabel")}
          required
          error={errors.role?.message}
        >
          <Select
            value={role}
            onValueChange={(val) =>
              setValue("role", val as RegisterFormValues["role"])
            }
          >
            <SelectTrigger className="h-10 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 text-sm text-[#13294e] focus:border-[#2d5ea8] focus:ring-2 focus:ring-[#2d5ea8]/15">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="customer">{t("roleCustomer")}</SelectItem>
              <SelectItem value="pharmacy_owner">{t("rolePartnerPharmacy")}</SelectItem>
              <SelectItem value="delivery">{t("roleDeliveryAgent")}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          label={t("passwordLabel")}
          htmlFor="reg-password"
          required
          error={errors.password?.message}
        >
          <div className="relative" suppressHydrationWarning>
            <Lock className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]/60" />
            <Input
              id="reg-password"
              type="password"
              data-lpignore="true"
              {...register("password")}
              className="h-10 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 ps-10 pe-3 text-sm text-[#13294e] placeholder:text-[#13294e]/40 focus-visible:border-[#2d5ea8] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2d5ea8]/15"
              placeholder={t("passwordMinPlaceholder")}
            />
          </div>
        </FormField>

        <FormField
          label={t("confirmPasswordLabel")}
          htmlFor="reg-confirm"
          required
          error={errors.confirmPassword?.message}
        >
          <div className="relative" suppressHydrationWarning>
            <Lock className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-[#2d5ea8]/60" />
            <Input
              id="reg-confirm"
              type="password"
              data-lpignore="true"
              {...register("confirmPassword")}
              className="h-10 rounded-xl border-[#2d5ea8]/20 bg-[#efece4]/45 ps-10 pe-3 text-sm text-[#13294e] placeholder:text-[#13294e]/40 focus-visible:border-[#2d5ea8] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#2d5ea8]/15"
              placeholder={t("confirmPasswordPlaceholder")}
            />
          </div>
        </FormField>
      </div>

      <div className="space-y-1 pt-1">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#13294e]/75">
          <Checkbox
            checked={acceptTerms}
            onCheckedChange={(checked) =>
              setValue("acceptTerms", checked === true, { shouldValidate: true })
            }
            className="border-[#2d5ea8]/35 data-[state=checked]:border-[#2d5ea8] data-[state=checked]:bg-[#2d5ea8] data-[state=checked]:text-white"
          />
          <span>
            {t("acceptTermsLabel")}
          </span>
        </label>
        {errors.acceptTerms && (
          <p className="text-xs font-medium text-rose-600">
            {errors.acceptTerms.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#ffb000] text-sm font-bold text-[#13294e] shadow-md shadow-[#ffb000]/20 transition-all hover:bg-[#e59e00] disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t("creatingAccount")}</span>
          </>
        ) : (
          <>
            <span>{t("createFreeAccount")}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </>
        )}
      </button>
    </form>
  );
}
