"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LifeBuoy, MapPin, MessageSquareWarning } from "lucide-react";
import { toast } from "sonner";
import { usersApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { FormField } from "@/components/shared/FormField";
import { ImageUploader } from "@/components/shared/ImageUploader";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const profileSchema = z.object({
  name: z.string().min(2, "Full name is required."),
  phone: z.string().min(8, "Valid phone number is required."),
  allergiesText: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfileView() {
  const t = useTranslations("account");
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      name: user?.name ?? (isMockApiMode() ? "Salma El-Masry" : ""),
      phone: user?.phone ?? (isMockApiMode() ? "+20 100 245 8891" : ""),
      allergiesText: user?.allergies?.join(", ") ?? (isMockApiMode() ? "Penicillin" : ""),
    },
  });

  const updateMutation = useMutation({
    mutationFn: (values: ProfileFormValues) => {
      if (!user && !isMockApiMode()) {
        throw new Error("Please sign in to update your profile.");
      }
      return usersApi.updateProfile(user?.id ?? "usr-customer-1", {
        name: values.name,
        phone: values.phone,
        avatarUrl,
        allergies: (values.allergiesText ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
    },
    onSuccess: (updated) => {
      setUser(updated);
      toast.success(t("profileSaved"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("profileSaveFailed"));
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("profileTitle")}
        subtitle={t("profileSubtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("profileBreadcrumb") },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit((vals) => updateMutation.mutate(vals))}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-8"
        >
          <ImageUploader
            label={t("uploadAvatar")}
            aspect="avatar"
            value={avatarUrl}
            onChange={setAvatarUrl}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t("fullName")} required error={errors.name?.message}>
              <Input {...register("name")} />
            </FormField>
            <FormField label={t("phoneNumber")} required error={errors.phone?.message}>
              <Input {...register("phone")} />
            </FormField>
          </div>

          <FormField label={t("emailAddress")}>
            <Input value={user?.email ?? "customer@pharmez.eg"} disabled />
          </FormField>

          <FormField
            label={t("knownAllergies")}
            hint={t("allergiesHint")}
          >
            <Input
              {...register("allergiesText")}
              placeholder={t("allergiesPlaceholder")}
            />
          </FormField>

          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? t("saving") : t("saveProfile")}
          </Button>
        </form>

        <div className="space-y-4 lg:col-span-4">
          <Link
            href="/addresses"
            className="flex items-start gap-3 rounded-3xl border border-[#e2ddd0] bg-white p-5 transition-colors hover:border-[#2d5ea8]"
          >
            <MapPin className="mt-0.5 h-5 w-5 text-[#2d5ea8]" />
            <div>
              <h3 className="font-bold text-slate-900">{t("addressesTitle")}</h3>
              <p className="text-xs text-slate-500">
                {t("savedAddresses")}
              </p>
            </div>
          </Link>

          <Link
            href="/complaints"
            className="flex items-start gap-3 rounded-3xl border border-[#e2ddd0] bg-white p-5 transition-colors hover:border-[#2d5ea8]"
          >
            <MessageSquareWarning className="mt-0.5 h-5 w-5 text-[#2d5ea8]" />
            <div>
              <h3 className="font-bold text-slate-900">{t("orderComplaints")}</h3>
            </div>
          </Link>

          <Link
            href="/tickets"
            className="flex items-start gap-3 rounded-3xl border border-[#e2ddd0] bg-white p-5 transition-colors hover:border-[#2d5ea8]"
          >
            <LifeBuoy className="mt-0.5 h-5 w-5 text-[#2d5ea8]" />
            <div>
              <h3 className="font-bold text-slate-900">{t("supportTickets")}</h3>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
