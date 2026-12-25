"use client";

import React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Bot, FileSearch, Mic, BookOpen } from "lucide-react";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { AiChatWindow } from "@/features/ai/components/AiChatWindow";

export default function AiHubPage() {
  const t = useTranslations("aiCenter");

  const quickCards = [
    {
      href: "/ai/chat",
      title: t("hub.cardChatTitle"),
      desc: t("hub.cardChatDesc"),
      icon: Bot,
    },
    {
      href: "/ai/prescriptions",
      title: t("hub.cardRxTitle"),
      desc: t("hub.cardRxDesc"),
      icon: FileSearch,
    },
    {
      href: "/ai/voice",
      title: t("hub.cardVoiceTitle"),
      desc: t("hub.cardVoiceDesc"),
      icon: Mic,
    },
    {
      href: "/ai/knowledge",
      title: t("hub.cardKnowledgeTitle"),
      desc: t("hub.cardKnowledgeDesc"),
      icon: BookOpen,
    },
  ];

  return (
    <AiCenterShell
      title={t("hub.title")}
      description={t("hub.description")}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs transition hover:border-[#2d5ea8] hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#efece4] text-[#2d5ea8] group-hover:bg-[#2d5ea8] group-hover:text-white transition">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-3 text-sm font-bold text-slate-900">
                  {card.title}
                </h2>
                <p className="mt-1 text-xs text-slate-600">{card.desc}</p>
              </Link>
            );
          })}
        </div>

        <AiChatWindow />
      </div>
    </AiCenterShell>
  );
}
