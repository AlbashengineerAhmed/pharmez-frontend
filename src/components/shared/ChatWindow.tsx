"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Paperclip, Send, Sparkles } from "lucide-react";
import type { ChatThread, User } from "@/types";
import { chatsApi } from "@/services/api";
import { getChatSocket } from "@/services/socket-client";
import { isMockApiMode } from "@/services/api-client";
import { useAppLocale } from "@/providers/LocaleContext";
import { formatDateTime } from "@/utils/date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/cn";

export function ChatWindow({
  thread,
  currentUser,
  onMessageSent,
}: {
  thread: ChatThread | null;
  currentUser: User | null;
  onMessageSent?: () => void;
}) {
  const { locale } = useAppLocale();
  const t = useTranslations("shared");
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<string | undefined>();
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread?.messages.length]);

  useEffect(() => {
    if (!thread) return;
    const socket = getChatSocket();
    if (!socket) return;
    const joinRoom = () => socket.emit("join_thread", { chatId: thread.id });
    if (socket.connected) joinRoom();
    socket.on("connect", joinRoom);
    const onNewMessage = () => onMessageSent?.();
    socket.on("message_received", onNewMessage);
    return () => {
      socket.off("connect", joinRoom);
      socket.off("message_received", onNewMessage);
    };
  }, [thread, onMessageSent]);

  if (!thread) {
    return (
      <div className="flex h-[520px] items-center justify-center rounded-3xl border border-dashed border-[#d8d2c3] bg-[#efece4]/60 p-8 text-center">
        <div className="max-w-xs space-y-2">
          <Sparkles className="mx-auto h-8 w-8 text-[#2d5ea8]" />
          <p className="text-base font-bold text-slate-900">
            {t("selectConversation")}
          </p>
          <p className="text-xs text-slate-500">
            {t("selectConversationDesc")}
          </p>
        </div>
      </div>
    );
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() && !attachment) return;
    setSending(true);
    try {
      const senderId = currentUser?.id ?? "usr-customer-1";
      const senderName = currentUser?.name ?? "Guest Customer";
      const senderRole = currentUser?.role ?? "customer";

      await chatsApi.sendMessage({
        threadId: thread.id,
        senderId,
        senderName,
        senderRole,
        content: draft.trim() || `Attached: ${attachment}`,
        attachmentName: attachment,
      });

      setDraft("");
      setAttachment(undefined);
      onMessageSent?.();

      // Provide a helpful simulated pharmacist reply in Mock Mode when customer writes
      if (isMockApiMode() && senderRole === "customer") {
        setTimeout(async () => {
          await chatsApi.sendMessage({
            threadId: thread.id,
            senderId: thread.pharmacyId,
            senderName: `${thread.pharmacyName} Pharmacist`,
            senderRole: "pharmacy_staff",
            content:
              "Thank you for reaching out! Our on-duty pharmacist has checked your inquiry and confirmed stock availability.",
          });
          onMessageSent?.();
        }, 650);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[540px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3.5">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            {locale === "ar" ? thread.pharmacyNameAr : thread.pharmacyName}
          </h3>
          <p className="text-xs text-slate-500">
            {t("patientPrefix")} {thread.customerName} • {t("realtimeChannel")}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          {t("online")}
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-5">
        {thread.messages.map((msg) => {
          const isMine =
            currentUser?.role === msg.senderRole ||
            currentUser?.id === msg.senderId;
          return (
            <div
              key={msg.id}
              className={cn(
                "flex flex-col max-w-[78%]",
                isMine ? "ms-auto items-end" : "me-auto items-start"
              )}
            >
              <span className="mb-1 text-[11px] font-semibold text-slate-400">
                {msg.senderName}
              </span>
              <div
                className={cn(
                  "rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                  isMine
                    ? "bg-[#2d5ea8] text-white rounded-ee-xs"
                    : "bg-[#efece4] text-slate-900 rounded-es-xs"
                )}
              >
                {msg.content}
                {msg.attachmentName && (
                  <p className="mt-1.5 text-xs underline opacity-90">
                    📎 {msg.attachmentName}
                  </p>
                )}
              </div>
              <span className="mt-1 text-[10px] text-slate-400">
                {formatDateTime(msg.createdAt, locale)}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="border-t border-[#e2ddd0] bg-[#efece4]/45 p-3"
      >
        {attachment && (
          <div className="mb-2 flex items-center justify-between rounded-xl border border-[#b9cef0] bg-[#eaf0fa] px-3 py-1.5 text-xs text-[#13294e]">
            <span>{t("attachedPrefix")} {attachment}</span>
            <button
              type="button"
              onClick={() => setAttachment(undefined)}
              className="font-bold underline cursor-pointer"
            >
              {t("remove")}
            </button>
          </div>
        )}
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={(e) => setAttachment(e.target.files?.[0]?.name)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => fileRef.current?.click()}
            aria-label={t("attachFile")}
          >
            <Paperclip className="h-4 w-4 text-slate-500" />
          </Button>
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("writeMessage")}
            className="rounded-full bg-white"
          />
          <Button type="submit" disabled={sending} className="shrink-0">
            <Send className="h-4 w-4 rtl:rotate-180" />
            {t("send")}
          </Button>
        </div>
      </form>
    </div>
  );
}
