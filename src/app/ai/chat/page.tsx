"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { AiChatWindow } from "@/features/ai/components/AiChatWindow";

export default function AiChatPage() {
  const t = useTranslations("aiCenter");
  return (
    <AiCenterShell
      title={t("chat.title")}
      description={t("chat.subtitle")}
    >
      <AiChatWindow />
    </AiCenterShell>
  );
}
