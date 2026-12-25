"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { BookOpen, RefreshCw, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiCenterShell } from "@/features/ai/components/AiCenterShell";
import { aiKnowledgeApi } from "@/services/api/ai/aiKnowledge.api";
import { useAuthStore } from "@/stores/auth.store";
import type { AiKnowledgeDocRecord } from "@/types/ai.types";

export default function AiKnowledgePage() {
  const t = useTranslations("aiCenter");
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "admin";
  const [docs, setDocs] = useState<AiKnowledgeDocRecord[]>([]);
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState<{
    answer: string;
    grounded: boolean;
    sources: Array<{ documentId: string; title: string; excerpt: string; score: number }>;
  } | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] =
    useState<AiKnowledgeDocRecord["sourceType"]>("faq");
  const [newText, setNewText] = useState("");

  const loadDocs = async () => {
    const list = await aiKnowledgeApi.listDocuments();
    setDocs(Array.isArray(list) ? list : []);
  };

  useEffect(() => {
    let active = true;
    void aiKnowledgeApi
      .listDocuments()
      .then((list) => {
        if (active) setDocs(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const res = await aiKnowledgeApi.search({ query });
    setSearchResult(res);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newText.trim()) return;
    await aiKnowledgeApi.createDocument({
      title: newTitle,
      sourceType: newType,
      rawText: newText,
    });
    setNewTitle("");
    setNewText("");
    await loadDocs();
  };

  return (
    <AiCenterShell
      title={t("knowledge.title")}
      description={t("knowledge.description")}
    >
      <div className="space-y-6">
        <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            {t("knowledge.searchTitle")}
          </h2>
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("knowledge.searchPlaceholder")}
              className="flex-1 rounded-full border border-[#d8d2c3] px-4 py-2 text-sm focus:border-[#2d5ea8] focus:outline-none"
            />
            <Button
              type="submit"
              className="rounded-full bg-[#2d5ea8] px-5 text-white hover:bg-[#1d427c]"
            >
              <Search className="me-1.5 h-4 w-4" />
              {t("knowledge.searchBtn")}
            </Button>
          </form>

          {searchResult ? (
            <div className="rounded-2xl border border-[#d8d2c3] bg-[#efece4] p-4 space-y-3">
              <p className="text-sm text-slate-900">{searchResult.answer}</p>
              {searchResult.sources.length > 0 ? (
                <div className="space-y-1.5 border-t border-[#d8d2c3] pt-2">
                  <p className="text-xs font-bold text-[#1d427c]">
                    {t("knowledge.sourcesCited")}
                  </p>
                  {searchResult.sources.map((s) => (
                    <div
                      key={s.documentId}
                      className="rounded-xl bg-white p-2.5 text-xs text-slate-700 border border-[#e2ddd0]"
                    >
                      <span className="font-bold">{s.title}</span> —{" "}
                      {s.excerpt.slice(0, 140)}...
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {isAdmin ? (
          <form
            onSubmit={handleCreate}
            className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900">
              {t("knowledge.adminUploadTitle")}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={t("knowledge.docTitlePlaceholder")}
                className="rounded-xl border border-[#d8d2c3] px-3 py-2 text-sm"
              />
              <select
                value={newType}
                onChange={(e) =>
                  setNewType(e.target.value as AiKnowledgeDocRecord["sourceType"])
                }
                className="rounded-xl border border-[#d8d2c3] px-3 py-2 text-sm"
              >
                <option value="faq">FAQ</option>
                <option value="pharmacy_policy">Pharmacy Policy</option>
                <option value="delivery_policy">Delivery Policy</option>
                <option value="return_policy">Return Policy</option>
                <option value="help_doc">Help Documentation</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder={t("knowledge.docTextPlaceholder")}
              className="w-full rounded-xl border border-[#d8d2c3] p-3 text-sm"
            />
            <Button
              type="submit"
              size="sm"
              className="rounded-full bg-[#2d5ea8] px-4 text-white hover:bg-[#1d427c]"
            >
              {t("knowledge.indexDocBtn")}
            </Button>
          </form>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          {docs.map((d) => (
            <div
              key={d._id}
              className="rounded-[24px] border border-[#e2ddd0] bg-white p-4 shadow-xs space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#2d5ea8]" />
                  <h3 className="text-sm font-bold text-slate-900">{d.title}</h3>
                </div>
                <span className="rounded-full bg-[#efece4] px-2.5 py-0.5 text-[11px] font-semibold text-[#1d427c]">
                  v{d.version} • {d.status}
                </span>
              </div>
              <p className="text-xs text-slate-600 line-clamp-3">{d.rawText}</p>
              {isAdmin ? (
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full border-[#d8d2c3]"
                    onClick={() =>
                      void aiKnowledgeApi.reindexDocument(d._id).then(loadDocs)
                    }
                  >
                    <RefreshCw className="me-1 h-3 w-3" />
                    {t("knowledge.reindexBtn")}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="rounded-full"
                    onClick={() =>
                      void aiKnowledgeApi.deleteDocument(d._id).then(loadDocs)
                    }
                  >
                    <Trash2 className="me-1 h-3 w-3" />
                    {t("knowledge.deleteBtn")}
                  </Button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </AiCenterShell>
  );
}
