"use client";

import { useState } from "react";
import {
  UploadCloud,
  ShieldAlert,
  ShieldCheck,
  FileType,
  Maximize2,
  HardDrive,
  RefreshCw,
  Trash2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { formatFileSize } from "@/lib/inspectImage";
import { MAX_FILE_SIZE_BYTES, type UploadedImageInfo } from "@/lib/types";

interface UploadInspectionPanelProps {
  image: UploadedImageInfo | null;
  isInspecting: boolean;
  onTriggerFilePicker: () => void;
  onFileSelected: (file: File) => void;
  onClearImage: () => void;
  onProceedToEdit: () => void;
}

export function UploadInspectionPanel({
  image,
  isInspecting,
  onTriggerFilePicker,
  onFileSelected,
  onClearImage,
  onProceedToEdit,
}: UploadInspectionPanelProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileSelected(e.dataTransfer.files[0]);
    }
  };

  const formatLabel = image
    ? image.type.replace("image/", "").toUpperCase()
    : "";

  if (!image) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onTriggerFilePicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onTriggerFilePicker();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`group flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400/40 ${
          isDragging
            ? "border-sky-400 bg-sky-100/70 dark:bg-sky-400/12"
            : "border-[#cbd5e1] dark:border-white/15 bg-[#f8fafc]/70 dark:bg-white/[0.02] hover:border-sky-400 dark:hover:border-sky-400/50 hover:bg-sky-50/70 dark:hover:bg-sky-400/[0.06]"
        }`}
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-sky-200 dark:border-sky-400/30 bg-sky-100/80 dark:bg-sky-400/12 text-sky-600 dark:text-sky-300">
          <UploadCloud className="h-6 w-6" />
        </div>
        <p className="text-sm font-medium text-[#0f172a] dark:text-white">
          Drop your AI-generated image here, or{" "}
          <span className="text-sky-600 dark:text-sky-300 underline underline-offset-4">
            browse files
          </span>
        </p>
        <p className="mt-1.5 text-xs text-[#475569] dark:text-[#9c9c9d] max-w-md">
          Inspects &amp; strips EXIF, XMP, IPTC, C2PA, and PNG prompt chunks from
          Gemini, ChatGPT, Midjourney, Firefly &amp; Stable Diffusion exports.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-[#475569] dark:text-[#9c9c9d]">
          <span className="rounded-md border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-white/[0.04] px-2 py-0.5">
            PNG
          </span>
          <span className="rounded-md border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-white/[0.04] px-2 py-0.5">
            JPG / JPEG
          </span>
          <span className="rounded-md border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-white/[0.04] px-2 py-0.5">
            WEBP
          </span>
          <span className="rounded-md border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-white/[0.04] px-2 py-0.5">
            MAX {MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB
          </span>
          <span className="rounded-md border border-sky-200 dark:border-sky-400/30 bg-sky-100/70 dark:bg-sky-400/12 px-2 py-0.5 text-sky-700 dark:text-sky-300">
            Ctrl+U
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Compact Live Thumbnail Preview */}
        <div className="md:col-span-5 relative overflow-hidden rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-black/40 flex items-center justify-center min-h-[210px] max-h-[260px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.previewUrl}
            alt={image.name}
            className="max-h-[248px] w-auto max-w-full object-contain"
          />
          {isInspecting && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-[#07080a]/80 backdrop-blur-sm">
              <span className="text-xs font-mono text-sky-700 dark:text-sky-300 animate-pulse">
                Scanning binary headers...
              </span>
            </div>
          )}
        </div>

        {/* Forensic Inspection Details */}
        <div className="md:col-span-7 flex flex-col gap-3">
          {/* Header with Filename & Actions */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc]/80 dark:bg-white/[0.03] px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-[#64748b] dark:text-[#9c9c9d]">
                Source Asset
              </p>
              <p
                className="text-xs font-mono font-medium text-[#0f172a] dark:text-white truncate"
                title={image.name}
              >
                {image.name}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onTriggerFilePicker}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] dark:border-white/12 bg-white dark:bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#0f172a] dark:text-white hover:border-sky-300 dark:hover:border-sky-400/40 hover:bg-sky-50 dark:hover:bg-sky-400/12 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Replace
              </button>
              <button
                type="button"
                onClick={onClearImage}
                aria-label="Remove uploaded image"
                className="inline-flex items-center justify-center rounded-lg border border-[#e2e8f0] dark:border-white/12 bg-white dark:bg-white/[0.05] p-1.5 text-[#475569] dark:text-[#9c9c9d] hover:border-sky-300 dark:hover:border-white/25 hover:text-[#0f172a] dark:hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* File Specs Grid */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc]/80 dark:bg-white/[0.03] p-2.5">
              <div className="flex items-center gap-1 text-[10px] text-[#64748b] dark:text-[#9c9c9d]">
                <Maximize2 className="h-3 w-3 shrink-0 text-sky-600 dark:text-sky-400" />
                Dimensions
              </div>
              <p className="mt-1 text-xs font-mono font-medium text-[#0f172a] dark:text-white truncate">
                {image.width}&times;{image.height}
              </p>
            </div>
            <div className="rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc]/80 dark:bg-white/[0.03] p-2.5">
              <div className="flex items-center gap-1 text-[10px] text-[#64748b] dark:text-[#9c9c9d]">
                <HardDrive className="h-3 w-3 shrink-0 text-sky-600 dark:text-sky-400" />
                File Size
              </div>
              <p className="mt-1 text-xs font-mono font-medium text-[#0f172a] dark:text-white truncate">
                {formatFileSize(image.size)}
              </p>
            </div>
            <div className="rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc]/80 dark:bg-white/[0.03] p-2.5">
              <div className="flex items-center gap-1 text-[10px] text-[#64748b] dark:text-[#9c9c9d]">
                <FileType className="h-3 w-3 shrink-0 text-sky-600 dark:text-sky-400" />
                Pipeline
              </div>
              <p className="mt-1 text-xs font-mono font-medium text-[#0f172a] dark:text-white truncate">
                {formatLabel} &rarr; JPG
              </p>
            </div>
          </div>

          {/* Forensic Metadata Inspection Badge (Strictly Sky/Cyan Palette) */}
          <div className="rounded-xl border border-sky-200 dark:border-sky-400/30 bg-sky-50/80 dark:bg-sky-400/10 px-3.5 py-3">
            <div className="flex items-start gap-2.5">
              {image.inspection.hasAnyMetadata ? (
                <ShieldAlert className="h-4 w-4 text-sky-600 dark:text-sky-300 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-sky-300 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-sky-950 dark:text-sky-100">
                  {image.inspection.hasAnyMetadata
                    ? "Embedded Metadata Detected — Ready to Strip"
                    : "Deep-Clean Ready"}
                </p>
                <p className="text-[11px] text-[#475569] dark:text-[#9c9c9d] mt-0.5 leading-relaxed">
                  {image.inspection.summary}
                </p>
                {(image.inspection.detectedTypes.length > 0 ||
                  image.inspection.aiSignals.length > 0) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {image.inspection.detectedTypes.map((type) => (
                      <span
                        key={type}
                        className="inline-flex items-center rounded-md border border-sky-300 dark:border-sky-400/35 bg-white dark:bg-sky-950/60 px-2 py-0.5 text-[10px] font-mono font-medium text-sky-800 dark:text-sky-200"
                      >
                        {type}
                      </span>
                    ))}
                    {image.inspection.aiSignals.map((sig) => (
                      <span
                        key={sig}
                        className="inline-flex items-center gap-1 rounded-md border border-sky-300 dark:border-sky-300/40 bg-sky-100 dark:bg-sky-400/18 px-2 py-0.5 text-[10px] font-mono font-medium text-sky-900 dark:text-sky-100"
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {sig}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action to Step 2 */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onProceedToEdit}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 dark:bg-sky-400 px-4 py-2 text-xs font-semibold text-white dark:text-[#07080a] hover:bg-sky-700 dark:hover:bg-sky-300 transition-colors cursor-pointer"
        >
          Continue to AI SEO &amp; Edit
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
