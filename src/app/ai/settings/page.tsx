"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import {
  AiErrorState,
  AiLoadingSkeleton,
} from "@/features/ai/components/AiStatusPrimitives";
import { aiUsageApi } from "@/services/api/ai/aiUsage.api";
import { useAuthStore } from "@/stores/auth.store";

export default function AiSettingsPage() {
  const t = useTranslations("aiCenter");
  const user = useAuthStore((s) => s.user);
  const [settings, setSettings] = useState<{
    aiEnabled: boolean;
    defaultLanguage: string;
    dailyLimits: { user: number; pharmacy: number; admin: number };
    models?: Record<string, string>;
    features: Array<{
      featureKey: string;
      enabled: boolean;
      allowedRoles: string[];
    }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const data = await aiUsageApi.getSettings();
    setSettings(data);
  };

  useEffect(() => {
    let active = true;
    void aiUsageApi
      .getSettings()
      .then((data) => {
        if (active) setSettings(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (user && user.role !== "admin") {
    return (
      <AiCenterShell title={t("settings.title")}>
        <AiErrorState message={t("settings.unauthorized")} />
      </AiCenterShell>
    );
  }

  return (
    <AiCenterShell
      title={t("settings.title")}
      description={t("settings.description")}
    >
      {loading ? <AiLoadingSkeleton rows={3} /> : null}
      {settings ? (
        <div className="space-y-6">
          <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              {t("settings.modelRegistryTitle")}
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              {Object.entries(settings.models ?? {}).map(([cap, model]) => (
                <div
                  key={cap}
                  className="rounded-2xl border border-[#e2ddd0] bg-[#f8f6f1] p-3"
                >
                  <p className="uppercase text-slate-500">{cap}</p>
                  <p className="mt-0.5 font-mono font-bold text-[#1d427c]">
                    {model}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              {t("settings.featureControlsTitle")}
            </h2>
            {(settings.features ?? []).map((f) => (
              <div
                key={f.featureKey}
                className="flex items-center justify-between rounded-2xl border border-[#e2ddd0] p-3.5 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">{f.featureKey}</p>
                  <p className="text-slate-500">
                    {f.allowedRoles.join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void aiUsageApi
                      .updateFeatureSetting(f.featureKey, {
                        enabled: !f.enabled,
                      })
                      .then(load)
                  }
                  className={`rounded-full px-3.5 py-1 font-bold ${f.enabled
                      ? "bg-[#2d5ea8]/10 text-[#1d427c]"
                      : "bg-slate-200 text-slate-600"
                    }`}
                >
                  {f.enabled ? t("settings.enabled") : t("settings.disabled")}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </AiCenterShell>
  );
}
