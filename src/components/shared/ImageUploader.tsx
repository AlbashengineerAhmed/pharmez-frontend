"use client";

import React, { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

export function ImageUploader({
  label,
  value,
  onChange,
  aspect = "square",
  maxSizeMb = 4,
  className,
}: {
  label?: string;
  value?: string;
  onChange: (dataUrl: string) => void;
  aspect?: "square" | "avatar";
  maxSizeMb?: number;
  className?: string;
}) {
  const t = useTranslations("shared");
  const resolvedLabel = label ?? t("uploadImageDefault");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const handleImage = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(t("invalidImageError"));
      return;
    }
    if (file.size > maxSizeMb * 1024 * 1024) {
      toast.error(t("imageExceedsLimit", { maxSizeMb }));
      return;
    }

    setProgress(35);
    const reader = new FileReader();
    reader.onload = () => {
      setProgress(100);
      setTimeout(() => {
        onChange(typeof reader.result === "string" ? reader.result : "");
        setProgress(null);
      }, 200);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImage(e.target.files?.[0])}
      />
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden border border-slate-200 bg-slate-100",
            aspect === "avatar" ? "rounded-full" : "rounded-2xl"
          )}
        >
          {value ? (
            <img
              src={value}
              alt={resolvedLabel}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImagePlus className="h-7 w-7 text-slate-400" />
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              {value ? t("changeImage") : resolvedLabel}
            </Button>
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange("")}
              >
                <Trash2 className="h-4 w-4 text-rose-600" />
                {t("remove")}
              </Button>
            )}
          </div>
          <p className="text-xs text-slate-500">{t("imageFormatsHint", { maxSizeMb })}</p>
        </div>
      </div>

      {progress !== null && (
        <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[#efece4]">
          <div
            className="h-full bg-[#2d5ea8] transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}
