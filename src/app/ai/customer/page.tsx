"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { AiChatWindow } from "@/features/ai/components/AiChatWindow";
import { AiProductResultCard } from "@/features/ai/components/AiResultCards";
import { aiSearchApi } from "@/services/api/ai/aiSearch.api";
import type { AiMedicineSearchResult } from "@/types/ai.types";

export default function CustomerAiPage() {
  const t = useTranslations("aiCenter");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AiMedicineSearchResult[]>([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [searching, setSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await aiSearchApi.searchMedicines({ query });
      setResults(res.results);
      setDisclaimer(res.disclaimer);
    } finally {
      setSearching(false);
    }
  };

  return (
    <AiCenterShell
      title={t("customer.title")}
      description={t("customer.description")}
    >
      <div className="space-y-6">
        <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">
            {t("customer.searchTitle")}
          </h2>
          <form onSubmit={handleSearch} className="mt-3 flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("customer.searchPlaceholder")}
              className="flex-1 rounded-full border border-[#d8d2c3] px-4 py-2 text-sm focus:border-[#2d5ea8] focus:outline-none"
            />
            <Button
              type="submit"
              disabled={searching}
              className="rounded-full bg-[#2d5ea8] px-5 text-white hover:bg-[#1d427c]"
            >
              <Search className="me-1.5 h-4 w-4" />
              {searching ? t("customer.searchingBtn") : t("customer.searchBtn")}
            </Button>
          </form>

          {results.length > 0 ? (
            <div className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((item) => (
                  <AiProductResultCard key={item.medicineId} item={item} />
                ))}
              </div>
              {disclaimer ? (
                <p className="text-xs text-slate-500">{disclaimer}</p>
              ) : null}
            </div>
          ) : null}
        </div>

        <AiChatWindow
          title={t("customer.chatTitle")}
          subtitle={t("customer.chatSubtitle")}
        />
      </div>
    </AiCenterShell>
  );
}
