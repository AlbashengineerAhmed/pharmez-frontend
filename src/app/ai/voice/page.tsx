"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { AiVoiceControls } from "@/features/ai/components/AiVoicePanel";

export default function AiVoicePage() {
  const t = useTranslations("aiCenter");
  return (
    <AiCenterShell
      title={t("voice.title")}
      description={t("voice.description")}
    >
      <AiVoiceControls />
    </AiCenterShell>
  );
}
