"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Plus } from "lucide-react";
import { toast } from "sonner";
import { chatsApi, pharmaciesApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useAppLocale } from "@/providers/LocaleContext";
import { ChatWindow } from "@/components/shared/ChatWindow";
import { PharmezSubBanner } from "@/components/shared/PharmezSubBanner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/utils/cn";

export function CustomerChatsView() {
  const t = useTranslations("chatsPage");
  const user = useAuthStore((s) => s.user);
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>("");
  const [newPhId, setNewPhId] = useState<string>("");

  const { data: pharmacies = [] } = useQuery({
    queryKey: ["pharmacies"],
    queryFn: () => pharmaciesApi.listPharmacies(),
  });

  const { data: threads = [] } = useQuery({
    queryKey: ["chats", "customer", user?.id],
    queryFn: () =>
      chatsApi.listThreads({ customerId: user?.id ?? "usr-customer-1" }),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const startMutation = useMutation({
    mutationFn: (pharmacyId: string) =>
      chatsApi.startThread({
        customerId: user?.id ?? "usr-customer-1",
        customerName: user?.name ?? "Customer",
        pharmacyId,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      setSelectedId(created.id);
      toast.success(t("openedChat", { name: locale === "ar" ? created.pharmacyNameAr : created.pharmacyName }));
    },
    onError: (err: unknown) => {
      toast.error((err as { message?: string })?.message ?? t("unableToStart"));
    },
  });

  const activeThread =
    threads.find((t) => t.id === selectedId) ?? threads[0] ?? null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PharmezSubBanner
        title={t("title")}
        subtitle={t("subtitle")}
        breadcrumbs={[
          { label: t("homeBreadcrumb"), href: "/home" },
          { label: t("chatsBreadcrumb") },
        ]}
      />

      {pharmacies.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4">
          <Select
            value={newPhId || pharmacies[0]?.id}
            onValueChange={setNewPhId}
          >
            <SelectTrigger className="w-72">
              <SelectValue placeholder={t("choosePharmacy")} />
            </SelectTrigger>
            <SelectContent>
              {pharmacies.map((ph) => (
                <SelectItem key={ph.id} value={ph.id}>
                  {locale === "ar" ? ph.nameAr : ph.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            disabled={startMutation.isPending}
            onClick={() => startMutation.mutate(newPhId || pharmacies[0].id)}
          >
            <Plus className="h-4 w-4" />
            {t("consultPharmacist")}
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-4">
          {threads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={() => setSelectedId(thread.id)}
              className={cn(
                "w-full rounded-3xl border p-4 text-start transition-colors cursor-pointer",
                activeThread?.id === thread.id
                  ? "border-[#2d5ea8] bg-[#eaf0fa]"
                  : "border-[#e2ddd0] bg-white hover:border-[#2d5ea8]/45"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                  <MessageSquare className="h-4 w-4 text-[#2d5ea8]" />
                  {locale === "ar" ? thread.pharmacyNameAr : thread.pharmacyName}
                </span>
                {thread.unreadCount > 0 && (
                  <span className="rounded-full bg-[#ffb000] px-2 py-0.5 text-[10px] font-bold text-[#111827]">
                    {thread.unreadCount}
                  </span>
                )}
              </div>
              <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">
                {thread.lastMessage}
              </p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8">
          <ChatWindow
            thread={activeThread}
            currentUser={user}
            onMessageSent={() =>
              queryClient.invalidateQueries({ queryKey: ["chats"] })
            }
          />
        </div>
      </div>
    </div>
  );
}
