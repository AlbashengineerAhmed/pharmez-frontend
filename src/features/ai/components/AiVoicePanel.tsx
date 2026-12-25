"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Square,
  Volume2,
  X,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { aiVoiceApi } from "@/services/api/ai/aiVoice.api";
import type { AiLanguage, AiLiveVoiceSession } from "@/types/ai.types";
import { AiErrorState, AiLanguageSelector } from "./AiStatusPrimitives";

export function AiAudioPlayer({
  audioBase64,
  mimeType,
  fallbackText,
}: {
  audioBase64?: string | null;
  mimeType?: string;
  fallbackText: string;
}) {
  const t = useTranslations("aiCenter");
  const speakBrowserFallback = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(fallbackText);
      window.speechSynthesis.speak(utter);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {audioBase64 ? (
        <audio
          controls
          src={`data:${mimeType ?? "audio/wav"};base64,${audioBase64}`}
          className="h-8"
        />
      ) : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="rounded-full border-[#d8d2c3]"
          onClick={speakBrowserFallback}
        >
          <Volume2 className="me-1.5 h-3.5 w-3.5 text-[#2d5ea8]" />
          {t("voice.replayResponse")}
        </Button>
      )}
    </div>
  );
}

export function AiAudioRecorder({
  language,
  onResult,
  onError,
}: {
  language: AiLanguage;
  onResult: (res: {
    transcript: string;
    reply: string;
    audioBase64?: string | null;
    mimeType?: string;
  }) => void;
  onError: (msg: string) => void;
}) {
  const t = useTranslations("aiCenter");
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        onError(t("voice.micUnsupported"));
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      cancelledRef.current = false;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        if (cancelledRef.current) return;

        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setProcessing(true);
        try {
          const res = await aiVoiceApi.transcribe({
            audioBlob: blob,
            language,
            durationSeconds: Math.max(1, seconds),
            speakResponse: true,
          });
          onResult({
            transcript: res.transcript,
            reply: res.reply,
            audioBase64: res.tts?.audioBase64,
            mimeType: res.tts?.mimeType,
          });
        } catch (err) {
          onError(
            err instanceof Error ? err.message : t("voice.micDenied"),
          );
        } finally {
          setProcessing(false);
          setSeconds(0);
        }
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      onError(t("voice.micDenied"));
    }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    setRecording(false);
  };

  const cancelRecording = () => {
    cancelledRef.current = true;
    recorderRef.current?.stop();
    setRecording(false);
    setSeconds(0);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {!recording ? (
        <Button
          type="button"
          disabled={processing}
          onClick={() => void startRecording()}
          className="rounded-full bg-[#2d5ea8] px-5 text-white hover:bg-[#1d427c]"
        >
          <Mic className="me-2 h-4 w-4" />
          {processing ? t("voice.processingAudio") : t("voice.pushToTalk")}
        </Button>
      ) : (
        <>
          <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
            <span className="h-2 w-2 rounded-full bg-red-600 animate-ping" />
            {t("voice.recording")} {seconds}s
          </span>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="rounded-full"
            onClick={stopRecording}
          >
            <Square className="me-1.5 h-3.5 w-3.5" />
            {t("voice.stopAndSend")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full border-[#d8d2c3]"
            onClick={cancelRecording}
          >
            <X className="me-1.5 h-3.5 w-3.5" />
            {t("voice.cancel")}
          </Button>
        </>
      )}
    </div>
  );
}

export function AiLiveVoicePanel({ language }: { language: AiLanguage }) {
  const t = useTranslations("aiCenter");
  const [session, setSession] = useState<AiLiveVoiceSession | null>(null);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session || session.status !== "active") return;
    const interval = setInterval(() => {
      setElapsed((s) => s + 1);
      if (new Date(session.expiresAt).getTime() <= Date.now()) {
        setSession((prev) => (prev ? { ...prev, status: "expired" } : null));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [session]);

  const startLive = async () => {
    setError(null);
    try {
      const created = await aiVoiceApi.createLiveSession({
        language,
        consentForAudioRetention: false,
      });
      setSession(created);
      setElapsed(0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to start Live Voice session.",
      );
    }
  };

  const stopLive = async () => {
    if (!session) return;
    await aiVoiceApi.endLiveSession(session.sessionId, elapsed);
    setSession({ ...session, status: "ended" });
  };

  return (
    <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            {t("voice.modeBTitle")}
          </h3>
          <p className="text-xs text-slate-500">{t("voice.modeBDesc")}</p>
        </div>
        {session?.status === "active" ? (
          <span className="rounded-full bg-[#2d5ea8]/10 px-3 py-1 text-xs font-bold text-[#1d427c]">
            {t("voice.connected")} • {elapsed}s
          </span>
        ) : null}
      </div>

      {error ? (
        <div className="mt-3">
          <AiErrorState message={error} onRetry={() => void startLive()} />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!session || session.status !== "active" ? (
          <Button
            type="button"
            onClick={() => void startLive()}
            className="rounded-full bg-[#2d5ea8] px-5 text-white hover:bg-[#1d427c]"
          >
            <PhoneCall className="me-2 h-4 w-4" />
            {session?.status === "expired"
              ? t("voice.reconnectLive")
              : t("voice.startLive")}
          </Button>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-[#d8d2c3]"
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? (
                <>
                  <MicOff className="me-1.5 h-4 w-4 text-red-600" />
                  {t("voice.unmute")}
                </>
              ) : (
                <>
                  <Mic className="me-1.5 h-4 w-4 text-[#2d5ea8]" />
                  {t("voice.mute")}
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="rounded-full"
              onClick={() => void stopLive()}
            >
              <PhoneOff className="me-1.5 h-4 w-4" />
              {t("voice.endSession")}
            </Button>
          </>
        )}
      </div>

      {session ? (
        <div className="mt-4 rounded-xl bg-[#efece4] p-3 text-xs text-slate-700">
          <p>
            Session: <span className="font-mono">{session.sessionId}</span> •
            Model: <span className="font-mono">{session.model}</span> •{" "}
            <span className="font-semibold">{session.status}</span>
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function AiVoiceControls() {
  const t = useTranslations("aiCenter");
  const [language, setLanguage] = useState<AiLanguage>("ar");
  const [result, setResult] = useState<{
    transcript: string;
    reply: string;
    audioBase64?: string | null;
    mimeType?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            {t("voice.modeATitle")}
          </h3>
          <p className="text-xs text-slate-500">{t("voice.modeADesc")}</p>
        </div>
        <AiLanguageSelector value={language} onChange={setLanguage} />
      </div>

      <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs space-y-4">
        <AiAudioRecorder
          language={language}
          onResult={(r) => {
            setError(null);
            setResult(r);
          }}
          onError={(msg) => setError(msg)}
        />

        {error ? (
          <div className="space-y-2">
            <AiErrorState message={error} />
            <Link
              href="/ai/chat"
              className="inline-block text-xs font-bold text-[#2d5ea8] underline"
            >
              {t("voice.textFallbackLink")} →
            </Link>
          </div>
        ) : null}

        {result ? (
          <div className="space-y-3 rounded-2xl border border-[#d8d2c3] bg-[#efece4] p-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {t("voice.transcriptLabel")}
              </p>
              <p className="text-sm text-slate-900">{result.transcript}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-[#2d5ea8]">
                {t("voice.aiResponseLabel")}
              </p>
              <p className="text-sm text-slate-900">{result.reply}</p>
            </div>
            <AiAudioPlayer
              audioBase64={result.audioBase64}
              mimeType={result.mimeType}
              fallbackText={result.reply}
            />
          </div>
        ) : null}
      </div>

      <AiLiveVoicePanel language={language} />
    </div>
  );
}
