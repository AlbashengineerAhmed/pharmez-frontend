"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { MessageSquare } from "lucide-react";
import { chatsApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { ChatWindow } from "@/components/shared/ChatWindow";
import { cn } from "@/utils/cn";

export function PharmacyChatsView() {
  const t = useTranslations("pharmacyPortal.chats");
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? "";
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>("");

  const { data: threads = [] } = useQuery({
    queryKey: ["chats", "pharmacy", pharmacyId],
    queryFn: () => chatsApi.listThreads({ pharmacyId }),
    enabled: Boolean(user) || isMockApiMode(),
  });

  const activeThread =
    threads.find((t) => t.id === selectedId) ?? threads[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("title")}</h2>
        <p className="text-sm text-slate-500">{t("subtitle")}</p>
      </div>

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
                  {thread.customerName}
                </span>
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
