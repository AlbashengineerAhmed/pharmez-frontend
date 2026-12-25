"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  Mic,
  Paperclip,
  RotateCcw,
  Send,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { aiChatApi } from "@/services/api/ai/aiChat.api";
import type {
  AiConversationSummary,
  AiLanguage,
  AiMessageRecord,
} from "@/types/ai.types";
import {
  AiEmptyState,
  AiErrorState,
  AiFeedback,
  AiLanguageSelector,
  AiTypingIndicator,
} from "./AiStatusPrimitives";
import {
  AiOrderStatusCard,
  AiPharmacyResultCard,
  AiProductResultCard,
} from "./AiResultCards";

export function AiPromptSuggestions({
  prompts,
  onSelect,
}: {
  prompts: string[];
  onSelect: (p: string) => void;
}) {
  if (!prompts.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {prompts.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onSelect(p)}
          className="rounded-full border border-[#d8d2c3] bg-[#efece4] px-3.5 py-1.5 text-xs font-semibold text-[#1d427c] transition hover:border-[#2d5ea8] hover:bg-[#2d5ea8] hover:text-white"
        >
          {p}
        </button>
      ))}
    </div>
  );
}

export function AiMessageActions({
  message,
  onRetry,
}: {
  message: AiMessageRecord;
  onRetry?: () => void;
}) {
  const t = useTranslations("aiCenter");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
      <AiFeedback messageId={message._id} />
      <button
        type="button"
        onClick={handleCopy}
        aria-label={t("chat.copyAria")}
        className="rounded-md p-1 hover:bg-[#efece4] hover:text-[#2d5ea8]"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[#2d5ea8]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          aria-label={t("chat.retry")}
          className="rounded-md p-1 hover:bg-[#efece4] hover:text-[#2d5ea8]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function AiStreamingMessage({ content }: { content: string }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2d5ea8]/10 text-[#2d5ea8]">
        <Bot className="h-4 w-4" />
      </div>
      <div className="max-w-[82%] rounded-2xl border border-[#e2ddd0] bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 shadow-xs">
        <p className="whitespace-pre-wrap">{content}</p>
      </div>
    </div>
  );
}

export function AiMessage({
  message,
  onRetry,
  onSelectSuggestion,
}: {
  message: AiMessageRecord;
  onRetry?: () => void;
  onSelectSuggestion?: (prompt: string) => void;
}) {
  const isUser = message.senderType === "user";
  const structured = message.structuredData ?? {};
  const medicines =
    ((structured.searchMedicines as {
      medicines?: Array<{
        id?: string;
        name?: string;
        nameAr?: string;
        genericName?: string;
        dosageForm?: string;
        strength?: string;
        basePrice?: number;
        requiresPrescription?: boolean;
      }>;
    })?.medicines) ?? [];
  const pharmacies =
    ((structured.findNearbyPharmacies as {
      pharmacies?: Array<{
        id: string;
        name: string;
        city?: string;
        deliveryFee?: number;
        ratingAverage?: number;
      }>;
    })?.pharmacies) ?? [];
  const order = (structured.getOrderStatus as {
    order?: {
      id?: string;
      orderNumber: string;
      status: string;
      totalAmount?: number;
      paymentStatus?: string;
    };
  })?.order;
  const orders =
    ((structured.getCustomerOrders as {
      orders?: Array<{
        id?: string;
        orderNumber: string;
        status: string;
        totalAmount?: number;
        paymentStatus?: string;
      }>;
    })?.orders) ?? [];

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isUser
            ? "bg-[#13294e] text-white"
            : "bg-[#2d5ea8]/10 text-[#2d5ea8]"
          }`}
      >
        {isUser ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div className={`max-w-[82%] space-y-2 ${isUser ? "items-end" : ""}`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${isUser
              ? "bg-[#2d5ea8] text-white"
              : "border border-[#e2ddd0] bg-white text-slate-800"
            }`}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {!isUser && Array.isArray(medicines) && medicines.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {medicines.slice(0, 4).map((m, idx) => (
              <AiProductResultCard
                key={m.id ?? idx}
                item={{
                  medicineId: m.id ?? String(idx),
                  sourceRecordId: m.id ?? String(idx),
                  name: m.name ?? "Medicine",
                  nameAr: m.nameAr,
                  genericName: m.genericName ?? "",
                  activeIngredients: [],
                  dosageForm: m.dosageForm ?? "",
                  strength: m.strength,
                  basePrice: m.basePrice ?? 0,
                  requiresPrescription: Boolean(m.requiresPrescription),
                  inStock: true,
                  availablePharmacies: [],
                }}
              />
            ))}
          </div>
        ) : null}

        {!isUser && Array.isArray(pharmacies) && pharmacies.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {pharmacies.slice(0, 4).map((p, idx) => (
              <AiPharmacyResultCard key={p.id ?? idx} pharmacy={p} />
            ))}
          </div>
        ) : null}

        {!isUser && order ? <AiOrderStatusCard order={order} /> : null}

        {!isUser && Array.isArray(orders) && orders.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {orders.slice(0, 4).map((o, idx) => (
              <AiOrderStatusCard key={o.id ?? o.orderNumber ?? idx} order={o} />
            ))}
          </div>
        ) : null}

        {!isUser &&
          message.suggestedPrompts &&
          message.suggestedPrompts.length > 0 &&
          onSelectSuggestion ? (
          <AiPromptSuggestions
            prompts={message.suggestedPrompts}
            onSelect={onSelectSuggestion}
          />
        ) : null}

        {!isUser ? (
          <AiMessageActions message={message} onRetry={onRetry} />
        ) : null}
      </div>
    </div>
  );
}

export function AiMessageInput({
  value,
  onChange,
  onSend,
  disabled,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const t = useTranslations("aiCenter");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled && value.trim()) onSend();
      }}
      className="flex items-center gap-2 rounded-full border border-[#d8d2c3] bg-white p-1.5 shadow-xs focus-within:border-[#2d5ea8]"
    >
      <Link
        href="/ai/prescriptions"
        aria-label={t("chat.uploadRxAria")}
        className="rounded-full p-2 text-slate-500 hover:bg-[#efece4] hover:text-[#2d5ea8]"
      >
        <Paperclip className="h-4 w-4" />
      </Link>
      <Link
        href="/ai/voice"
        aria-label={t("chat.openVoiceAria")}
        className="rounded-full p-2 text-slate-500 hover:bg-[#efece4] hover:text-[#2d5ea8]"
      >
        <Mic className="h-4 w-4" />
      </Link>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? t("chat.inputPlaceholder")}
        disabled={disabled}
        className="flex-1 bg-transparent px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
      />
      <Button
        type="submit"
        size="sm"
        disabled={disabled || !value.trim()}
        className="rounded-full bg-[#2d5ea8] px-4 text-white hover:bg-[#1d427c]"
      >
        <Send className="h-4 w-4" />
      </Button>
    </form>
  );
}

export function AiSidebar({
  conversations = [],
  activeId,
  onSelect,
  onNewChat,
  onDelete,
}: {
  conversations?: AiConversationSummary[];
  activeId?: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
}) {
  const t = useTranslations("aiCenter");
  const safeConversations = Array.isArray(conversations) ? conversations : [];
  return (
    <aside className="flex w-full flex-col rounded-[24px] border border-[#e2ddd0] bg-white p-3.5 lg:w-72 shrink-0">
      <Button
        onClick={onNewChat}
        className="w-full justify-start gap-2 rounded-full bg-[#2d5ea8] text-white hover:bg-[#1d427c]"
      >
        <MessageSquarePlus className="h-4 w-4" />
        <span>{t("chat.newConversation")}</span>
      </Button>
      <div className="mt-3 flex-1 space-y-1 overflow-y-auto max-h-[520px]">
        {safeConversations.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-slate-400">
            {t("chat.noConversations")}
          </p>
        ) : (
          safeConversations.map((c) => (
            <div
              key={c._id}
              className={`group flex items-center justify-between rounded-xl px-3 py-2 text-xs transition ${activeId === c._id
                  ? "bg-[#efece4] font-bold text-[#1d427c]"
                  : "text-slate-700 hover:bg-[#f8f6f1]"
                }`}
            >
              <button
                type="button"
                onClick={() => onSelect(c._id)}
                className="flex-1 truncate text-start"
              >
                {c.title}
              </button>
              <button
                type="button"
                onClick={() => onDelete(c._id)}
                aria-label={t("chat.deleteAria")}
                className="ms-2 opacity-60 hover:text-red-600 group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

export function AiChatWindow({
  suggestedPrompts,
  title,
  subtitle,
}: {
  suggestedPrompts?: string[];
  title?: string;
  subtitle?: string;
}) {
  const t = useTranslations("aiCenter");
  const [conversations, setConversations] = useState<AiConversationSummary[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | undefined>();
  const [messages, setMessages] = useState<AiMessageRecord[]>([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState<AiLanguage>("ar");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const loadConversations = async () => {
    try {
      const res = await aiChatApi.listConversations();
      setConversations(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    let active = true;
    void aiChatApi
      .listConversations()
      .then((res) => {
        if (active) setConversations(Array.isArray(res?.items) ? res.items : []);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSelectConversation = async (id: string) => {
    setActiveConvId(id);
    setError(null);
    try {
      const msgs = await aiChatApi.getMessages(id);
      setMessages(Array.isArray(msgs) ? msgs : []);
    } catch {
      setError(t("chat.loadHistoryError"));
    }
  };

  const handleDeleteConversation = async (id: string) => {
    await aiChatApi.deleteConversation(id);
    setConversations((prev) => prev.filter((c) => c._id !== id));
    if (activeConvId === id) {
      setActiveConvId(undefined);
      setMessages([]);
    }
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text) return;
    if (!overrideText) setInput("");
    setError(null);

    const optimisticUser: AiMessageRecord = {
      _id: `temp_${Date.now()}`,
      conversationId: activeConvId ?? "new",
      senderType: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setLoading(true);

    try {
      const res = await aiChatApi.sendMessage({
        conversationId: activeConvId,
        message: text,
        language,
      });
      setActiveConvId(res.conversation.id);
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== optimisticUser._id),
        res.userMessage,
        res.assistantMessage,
      ]);
      await loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("chat.sendError"));
    } finally {
      setLoading(false);
    }
  };

  const defaultSuggestions =
    suggestedPrompts ??
    (language === "en"
      ? [
        "Where is my order?",
        "Find pharmacies near my selected address",
        "Search the medicine catalog",
        "How do I upload a prescription?",
      ]
      : [
        "أين طلبي الآن؟",
        "ابحث عن صيدليات قريبة من عنواني",
        "ابحث في كتالوج الأدوية",
        "كيف أرفع روشتة طبية؟",
      ]);

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <AiSidebar
        conversations={conversations}
        activeId={activeConvId}
        onSelect={handleSelectConversation}
        onNewChat={() => {
          setActiveConvId(undefined);
          setMessages([]);
          setError(null);
        }}
        onDelete={handleDeleteConversation}
      />

      <div className="flex flex-1 flex-col rounded-[24px] border border-[#e2ddd0] bg-[#f8f6f1] shadow-xs min-h-[600px]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2ddd0] bg-white px-5 py-3.5 rounded-t-[24px]">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {title ?? t("chat.title")}
            </h2>
            <p className="text-xs text-slate-500">
              {subtitle ?? t("chat.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AiLanguageSelector value={language} onChange={setLanguage} />
            {messages.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                className="rounded-full border-[#d8d2c3]"
                onClick={() => {
                  setActiveConvId(undefined);
                  setMessages([]);
                }}
              >
                {t("chat.clear")}
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[520px]">
          {messages.length === 0 ? (
            <AiEmptyState
              title={t("chat.emptyTitle")}
              description={t("chat.emptyDesc")}
              action={
                <AiPromptSuggestions
                  prompts={defaultSuggestions}
                  onSelect={(p) => void handleSend(p)}
                />
              }
            />
          ) : (
            messages.map((m) => (
              <AiMessage
                key={m._id}
                message={m}
                onSelectSuggestion={(p) => void handleSend(p)}
              />
            ))
          )}
          {loading ? <AiTypingIndicator /> : null}
          {error ? (
            <AiErrorState
              message={error}
              onRetry={() => {
                const lastUser = [...messages]
                  .reverse()
                  .find((m) => m.senderType === "user");
                if (lastUser) void handleSend(lastUser.content);
              }}
            />
          ) : null}
          <div ref={endRef} />
        </div>

        <div className="border-t border-[#e2ddd0] bg-white p-4 rounded-b-[24px]">
          <AiMessageInput
            value={input}
            onChange={setInput}
            onSend={() => void handleSend()}
            disabled={loading}
          />
        </div>
      </div>
    </div>
  );
}
