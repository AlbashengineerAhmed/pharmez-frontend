"use client";

import React, { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FileText, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

export interface UploadedFileMeta {
  file?: File;
  fileName: string;
  fileType: "image" | "pdf";
  fileSizeKb: number;
  previewUrl: string;
}

export function FileUploader({
  label,
  accept = "image/*,application/pdf",
  maxSizeMb = 5,
  value,
  onChange,
  className,
}: {
  label?: string;
  accept?: string;
  maxSizeMb?: number;
  value?: UploadedFileMeta | null;
  onChange: (file: UploadedFileMeta | null) => void;
  className?: string;
}) {
  const t = useTranslations("shared");
  const resolvedLabel = label ?? t("uploadDocumentDefault");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (file.size > maxSizeMb * 1024 * 1024) {
      toast.error(t("fileExceedsLimit", { maxSizeMb }));
      return;
    }

    const isPdf = file.type === "application/pdf" || file.name.endsWith(".pdf");
    setProgress(20);

    const reader = new FileReader();
    reader.onload = () => {
      setProgress(75);
      setTimeout(() => {
        onChange({
          file,
          fileName: file.name,
          fileType: isPdf ? "pdf" : "image",
          fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
          previewUrl: typeof reader.result === "string" ? reader.result : "",
        });
        setProgress(null);
      }, 220);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className={cn("space-y-3", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />

      {!value ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-[#2d5ea8]/35 bg-[#efece4]/55 px-6 py-8 text-center transition-colors hover:border-[#2d5ea8] hover:bg-[#eaf0fa]/70 cursor-pointer"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2d5ea8]/12 text-[#2d5ea8]">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-slate-900">{resolvedLabel}</p>
          <p className="text-xs text-slate-500">
            {t("fileFormatsHint", { maxSizeMb })}
          </p>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#2d5ea8]/30 bg-[#eaf0fa]/70 p-3.5">
          <div className="flex items-center gap-3 overflow-hidden">
            {value.fileType === "image" && value.previewUrl ? (
              <img
                src={value.previewUrl}
                alt={value.fileName}
                className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2d5ea8]/20 bg-white text-[#2d5ea8]">
                <FileText className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {value.fileName}
              </p>
              <p className="text-xs text-slate-500">
                {value.fileType.toUpperCase()} • {value.fileSizeKb} {t("kbUnit")}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onChange(null)}
            aria-label={t("removeFileAria")}
          >
            <Trash2 className="h-4 w-4 text-rose-600" />
          </Button>
        </div>
      )}

      {progress !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#efece4]">
          <div
            className="h-full bg-[#2d5ea8] transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}
