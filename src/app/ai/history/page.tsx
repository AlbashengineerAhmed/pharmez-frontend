"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { MessageSquare, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import {
  AiEmptyState,
  AiLoadingSkeleton,
} from "@/features/ai/components/AiStatusPrimitives";
import { aiChatApi } from "@/services/api/ai/aiChat.api";
import type { AiConversationSummary } from "@/types/ai.types";

export default function AiHistoryPage() {
  const t = useTranslations("aiCenter");
  const [items, setItems] = useState<AiConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void aiChatApi
      .listConversations(1, 50)
      .then((res) => {
        if (active) setItems(Array.isArray(res?.items) ? res.items : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AiCenterShell
      title={t("history.title")}
      description={t("history.description")}
    >
      {loading ? (
        <AiLoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <AiEmptyState
          title={t("history.emptyTitle")}
          description={t("history.emptyDesc")}
          action={
            <Link href="/ai/chat">
              <Button className="rounded-full bg-[#2d5ea8] px-5 text-white hover:bg-[#1d427c]">
                {t("history.openChatBtn")}
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((c) => (
            <div
              key={c._id}
              className="flex items-center justify-between rounded-[24px] border border-[#e2ddd0] bg-white p-4 shadow-xs"
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="h-5 w-5 text-[#2d5ea8]" />
                <div>
                  <p className="text-sm font-bold text-slate-900">{c.title}</p>
                  <p className="text-xs text-slate-500">
                    {c.roleContext} • {c.language} •{" "}
                    {new Date(c.updatedAt).toLocaleString()}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full border-[#d8d2c3]"
                onClick={() =>
                  void aiChatApi
                    .deleteConversation(c._id)
                    .then(() =>
                      setItems((prev) => prev.filter((x) => x._id !== c._id)),
                    )
                }
              >
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </AiCenterShell>
  );
}
