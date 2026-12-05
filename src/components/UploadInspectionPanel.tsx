"use client";

import { useRef, useState } from "react";
import {
  UploadCloud,
  Image as ImageIcon,
  ShieldAlert,
  ShieldCheck,
  FileType,
  Maximize2,
  HardDrive,
  RefreshCw,
  Trash2,
  Sparkles,
} from "lucide-react";
import { formatFileSize } from "@/lib/inspectImage";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  type UploadedImageInfo,
} from "@/lib/types";

interface UploadInspectionPanelProps {
  image: UploadedImageInfo | null;
  isInspecting: boolean;
  onFileSelected: (file: File) => void;
  onClearImage: () => void;
}

export function UploadInspectionPanel({
  image,
  isInspecting,
  onFileSelected,
  onClearImage,
}: UploadInspectionPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const formatLabel = image
    ? image.type.replace("image/", "").toUpperCase()
    : "";

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-emerald-400" />
              Source Image &amp; Metadata Inspector
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Upload PNG, JPG/JPEG, or WEBP up to 15MB
            </p>
          </div>
          {image && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700/80 transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={onClearImage}
                aria-label="Remove uploaded image"
                className="inline-flex items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_MIME_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {!image ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`group relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-all cursor-pointer ${
              isDragging
                ? "border-emerald-400 bg-emerald-500/10"
                : "border-zinc-700/80 bg-zinc-950/60 hover:border-emerald-500/50 hover:bg-zinc-900/80"
            }`}
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-emerald-400 shadow-inner group-hover:scale-105 transition-transform">
              <UploadCloud className="h-7 w-7" />
            </div>
            <p className="text-sm font-medium text-zinc-100">
              Drop your AI-generated image here, or{" "}
              <span className="text-emerald-400 underline underline-offset-4">
                browse files
              </span>
            </p>
            <p className="mt-1.5 text-xs text-zinc-400 max-w-sm">
              Works with Gemini, ChatGPT / DALL-E, Midjourney, Firefly &amp;
              Stable Diffusion exports.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono text-zinc-500">
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5">
                PNG
              </span>
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5">
                JPG / JPEG
              </span>
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5">
                WEBP
              </span>
              <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5">
                MAX {MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Live Preview */}
            <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 flex items-center justify-center min-h-[260px] max-h-[420px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.previewUrl}
                alt={image.name}
                className="max-h-[400px] w-auto max-w-full object-contain"
              />
              {isInspecting && (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/70 backdrop-blur-xs">
                  <span className="text-xs font-medium text-zinc-200 animate-pulse">
                    Scanning image headers...
                  </span>
                </div>
              )}
            </div>

            {/* Metadata Detection Status Badge */}
            <div
              className={`rounded-xl border px-3.5 py-3 ${
                image.inspection.hasAnyMetadata
                  ? "border-amber-500/35 bg-amber-500/10"
                  : "border-emerald-500/30 bg-emerald-500/10"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {image.inspection.hasAnyMetadata ? (
                  <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-semibold ${
                      image.inspection.hasAnyMetadata
                        ? "text-amber-200"
                        : "text-emerald-200"
                    }`}
                  >
                    {image.inspection.hasAnyMetadata
                      ? "Existing Metadata Detected"
                      : "Deep-Clean Ready"}
                  </p>
                  <p className="text-[11px] text-zinc-300/90 mt-0.5 leading-relaxed">
                    {image.inspection.summary}
                  </p>

                  {(image.inspection.detectedTypes.length > 0 ||
                    image.inspection.aiSignals.length > 0) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {image.inspection.detectedTypes.map((type) => (
                        <span
                          key={type}
                          className="inline-flex items-center rounded-md bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono font-medium text-amber-200"
                        >
                          {type}
                        </span>
                      ))}
                      {image.inspection.aiSignals.map((sig) => (
                        <span
                          key={sig}
                          className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 border border-rose-400/30 px-2 py-0.5 text-[10px] font-medium text-rose-200"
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

            {/* File Specs Grid */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <Maximize2 className="h-3 w-3" />
                  Dimensions
                </div>
                <p className="mt-1 text-xs font-mono font-medium text-zinc-200">
                  {image.width} &times; {image.height} px
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <HardDrive className="h-3 w-3" />
                  File Size
                </div>
                <p className="mt-1 text-xs font-mono font-medium text-zinc-200">
                  {formatFileSize(image.size)}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <FileType className="h-3 w-3" />
                  Format
                </div>
                <p className="mt-1 text-xs font-mono font-medium text-zinc-200">
                  {formatLabel} &rarr; JPG
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800/70 bg-zinc-950/50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-zinc-500 shrink-0">Original file</span>
              <span
                className="font-mono text-zinc-300 truncate"
                title={image.name}
              >
                {image.name}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Pipeline Guarantee Card */}
      <div className="rounded-2xl border border-zinc-800/70 bg-zinc-900/40 p-4 text-xs text-zinc-400 space-y-2">
        <p className="font-semibold text-zinc-200">
          3-Step Server-Side Clean Pipeline
        </p>
        <ol className="space-y-1.5 list-decimal list-inside text-[11px] leading-relaxed">
          <li>
            <span className="text-zinc-200 font-medium">100% Strip:</span>{" "}
            Re-encodes pixels with <code className="text-emerald-300">sharp</code>{" "}
            (MozJPEG Q95) so zero EXIF, XMP, IPTC, C2PA, or AI prompt chunks survive.
          </li>
          <li>
            <span className="text-zinc-200 font-medium">SEO Optimize:</span>{" "}
            Optional Gemini 2.5 Flash vision analysis crafts natural, keyword-targeted metadata.
          </li>
          <li>
            <span className="text-zinc-200 font-medium">Windows Native EXIF:</span>{" "}
            Injects UTF-16LE <code className="text-sky-300">XP*</code>, ASCII, and
            Star Rating tags visible in Windows{" "}
            <span className="text-zinc-200">Properties &rarr; Details</span>.
          </li>
        </ol>
      </div>
    </div>
  );
}
