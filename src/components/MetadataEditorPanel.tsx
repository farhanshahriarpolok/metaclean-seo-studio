"use client";

import { useState } from "react";
import {
  Sparkles,
  Loader2,
  Tag,
  Plus,
  X,
  Star,
  FileEdit,
  ArrowLeft,
  ArrowRight,
  CopyCheck,
} from "lucide-react";
import {
  PLATFORM_PRESETS,
  type MediaMode,
  type PlatformPreset,
  type SeoMetadata,
} from "@/lib/types";

interface MetadataEditorPanelProps {
  mediaMode: MediaMode;
  hasImage: boolean;
  batchCount: number;
  preset: PlatformPreset;
  onPresetChange: (preset: PlatformPreset) => void;
  metadata: SeoMetadata;
  onMetadataChange: (updater: (prev: SeoMetadata) => SeoMetadata) => void;
  isGenerating: boolean;
  batchAiProgress: { current: number; total: number } | null;
  onGenerateWithAi: () => void;
  onGenerateAllWithAi: () => void;
  onApplyAuthorRatingToAll: () => void;
  onBackToUpload: () => void;
  onProceedToExport: () => void;
}

export function MetadataEditorPanel({
  mediaMode,
  hasImage,
  batchCount,
  preset,
  onPresetChange,
  metadata,
  onMetadataChange,
  isGenerating,
  batchAiProgress,
  onGenerateWithAi,
  onGenerateAllWithAi,
  onApplyAuthorRatingToAll,
  onBackToUpload,
  onProceedToExport,
}: MetadataEditorPanelProps) {
  const [tagInput, setTagInput] = useState("");

  const addTagsFromInput = (raw: string) => {
    const incoming = raw
      .split(/[,;]+/)
      .map((item) => item.replace(/^#+/, "").trim())
      .filter((item) => item.length > 0);

    if (incoming.length === 0) return;

    onMetadataChange((prev) => {
      const existingLower = new Set(prev.tags.map((t) => t.toLowerCase()));
      const merged = [...prev.tags];
      for (const t of incoming) {
        if (!existingLower.has(t.toLowerCase())) {
          merged.push(t);
          existingLower.add(t.toLowerCase());
        }
      }
      return { ...prev, tags: merged.slice(0, 20) };
    });
    setTagInput("");
  };

  const removeTag = (indexToRemove: number) => {
    onMetadataChange((prev) => ({
      ...prev,
      tags: prev.tags.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const activePresetInfo = PLATFORM_PRESETS.find((p) => p.id === preset);

  const inputBaseClass =
    "w-full rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/[0.04] px-3 py-2 text-xs text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] focus:border-sky-500 dark:focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:focus:ring-sky-400/20 transition-colors";

  return (
    <div className="space-y-4">
      {/* AI Preset Bar + Auto-Generate CTA */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-sky-200 dark:border-sky-400/25 bg-sky-50/70 dark:bg-sky-400/[0.07] p-3.5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-[#0f172a] dark:text-white">
              Platform Preset
            </span>
            <div className="inline-flex rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-white dark:bg-black/40 p-0.5">
              {PLATFORM_PRESETS.map((option) => {
                const isActive = preset === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onPresetChange(option.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-sky-100 dark:bg-sky-400/20 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-400/35"
                        : "text-[#475569] dark:text-[#9c9c9d] border border-transparent hover:text-[#0f172a] dark:hover:text-white"
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
          {activePresetInfo && (
            <p className="text-[11px] text-[#475569] dark:text-[#9c9c9d]">
              {activePresetInfo.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onGenerateWithAi}
            disabled={!hasImage || isGenerating || Boolean(batchAiProgress)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 dark:bg-sky-400 px-3.5 py-2 text-xs font-semibold text-white dark:text-[#07080a] hover:bg-sky-700 dark:hover:bg-sky-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            {isGenerating && !batchAiProgress ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {batchCount > 1 ? "AI Selected" : "Auto-Generate with AI"}
                <kbd className="ml-0.5 rounded bg-white/20 dark:bg-black/20 px-1.5 py-0.5 text-[10px] font-mono">
                  Ctrl+G
                </kbd>
              </>
            )}
          </button>

          {batchCount > 1 && (
            <button
              type="button"
              onClick={onGenerateAllWithAi}
              disabled={!hasImage || isGenerating || Boolean(batchAiProgress)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-400/40 bg-white dark:bg-sky-400/15 px-3.5 py-2 text-xs font-semibold text-sky-700 dark:text-sky-200 hover:bg-sky-50 dark:hover:bg-sky-400/25 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              {batchAiProgress ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating SEO {batchAiProgress.current} /{" "}
                  {batchAiProgress.total}...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Auto-Generate All ({batchCount})
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Batch AI Progress Bar */}
      {batchAiProgress && (
        <div className="rounded-xl border border-sky-200 dark:border-sky-400/30 bg-sky-50/80 dark:bg-sky-400/[0.08] px-3.5 py-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-sky-800 dark:text-sky-200">
            <span>
              Generating SEO {batchAiProgress.current} /{" "}
              {batchAiProgress.total}...
            </span>
            <span>
              {Math.round(
                (batchAiProgress.current / batchAiProgress.total) * 100
              )}
              %
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-200/70 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-sky-600 dark:bg-sky-400 transition-all duration-300"
              style={{
                width: `${Math.round(
                  (batchAiProgress.current / batchAiProgress.total) * 100
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Quick Batch Apply Bar */}
      {batchCount > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc]/80 dark:bg-white/[0.02] px-3.5 py-2">
          <span className="text-[11px] text-[#475569] dark:text-[#9c9c9d]">
            Editing selected item &mdash; apply your brand author &amp; rating
            across all {batchCount} queued files:
          </span>
          <button
            type="button"
            onClick={onApplyAuthorRatingToAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-400/30 bg-sky-50 dark:bg-sky-400/12 px-2.5 py-1 text-[11px] font-medium text-sky-700 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-400/20 transition-colors cursor-pointer"
          >
            <CopyCheck className="h-3.5 w-3.5" />
            Apply Author &amp; Rating to All
          </button>
        </div>
      )}

      {/* Full Manual SEO Metadata Editor */}
      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="seo-filename"
              className="block text-[11px] font-medium text-[#0f172a] dark:text-slate-200 mb-1"
            >
              SEO Filename
            </label>
            <div className="relative">
              <FileEdit className="h-3.5 w-3.5 text-[#64748b] dark:text-[#9c9c9d] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="seo-filename"
                type="text"
                value={metadata.filename}
                onChange={(e) =>
                  onMetadataChange((prev) => ({
                    ...prev,
                    filename: e.target.value,
                  }))
                }
                placeholder={
                  mediaMode === "video"
                    ? "modern-minimalist-workspace.mp4"
                    : "modern-minimalist-workspace.jpg"
                }
                className="w-full rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/[0.04] pl-8 pr-3 py-2 text-xs font-mono text-sky-700 dark:text-sky-300 placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] focus:border-sky-500 dark:focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:focus:ring-sky-400/20 transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="seo-author"
              className="block text-[11px] font-medium text-[#0f172a] dark:text-slate-200 mb-1"
            >
              Author / Brand Name
            </label>
            <input
              id="seo-author"
              type="text"
              value={metadata.author}
              onChange={(e) =>
                onMetadataChange((prev) => ({
                  ...prev,
                  author: e.target.value,
                }))
              }
              placeholder="Your Brand or Creator Name"
              className={inputBaseClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="seo-title"
              className="block text-[11px] font-medium text-[#0f172a] dark:text-slate-200 mb-1"
            >
              Title{" "}
              <span className="font-mono text-[10px] text-[#64748b] dark:text-[#9c9c9d]">
                (XPTitle)
              </span>
            </label>
            <input
              id="seo-title"
              type="text"
              value={metadata.title}
              onChange={(e) =>
                onMetadataChange((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Modern Minimalist Home Office Desk Setup"
              className={inputBaseClass}
            />
          </div>

          <div>
            <label
              htmlFor="seo-subject"
              className="block text-[11px] font-medium text-[#0f172a] dark:text-slate-200 mb-1"
            >
              Subject{" "}
              <span className="font-mono text-[10px] text-[#64748b] dark:text-[#9c9c9d]">
                (XPSubject)
              </span>
            </label>
            <input
              id="seo-subject"
              type="text"
              value={metadata.subject}
              onChange={(e) =>
                onMetadataChange((prev) => ({
                  ...prev,
                  subject: e.target.value,
                }))
              }
              placeholder="Workspace Design & Productivity Inspiration"
              className={inputBaseClass}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label
              htmlFor="seo-description"
              className="text-[11px] font-medium text-[#0f172a] dark:text-slate-200"
            >
              Description / Comments{" "}
              <span className="font-mono text-[10px] text-[#64748b] dark:text-[#9c9c9d]">
                (XPComment · ImageDescription)
              </span>
            </label>
            <span className="text-[10px] font-mono text-[#64748b] dark:text-[#9c9c9d]">
              {metadata.description.length} chars
            </span>
          </div>
          <textarea
            id="seo-description"
            rows={2}
            value={metadata.description}
            onChange={(e) =>
              onMetadataChange((prev) => ({
                ...prev,
                description: e.target.value,
              }))
            }
            placeholder="Write a clear, natural SEO description summarizing the visual subject and context..."
            className={`${inputBaseClass} resize-y`}
          />
        </div>

        {/* SEO Tags / Keywords */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label
              htmlFor="seo-tag-input"
              className="text-[11px] font-medium text-[#0f172a] dark:text-slate-200 flex items-center gap-1.5"
            >
              <Tag className="h-3 w-3 text-sky-600 dark:text-sky-400" />
              SEO Tags / Keywords
            </label>
            <span
              className={`text-[10px] font-mono ${
                metadata.tags.length >= 8 && metadata.tags.length <= 12
                  ? "text-sky-600 dark:text-sky-300 font-medium"
                  : "text-[#64748b] dark:text-[#9c9c9d]"
              }`}
            >
              {metadata.tags.length} tags (target 8–12)
            </span>
          </div>

          <div className="flex gap-2 mb-2">
            <input
              id="seo-tag-input"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTagsFromInput(tagInput);
                }
              }}
              placeholder="Type keyword + Enter (or paste comma-separated tags)"
              className={`flex-1 ${inputBaseClass}`}
            />
            <button
              type="button"
              onClick={() => addTagsFromInput(tagInput)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] dark:border-white/12 bg-white dark:bg-white/[0.05] px-3 py-2 text-xs font-medium text-[#0f172a] dark:text-white hover:border-sky-300 dark:hover:border-sky-400/40 hover:bg-sky-50 dark:hover:bg-sky-400/12 transition-colors cursor-pointer shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          {metadata.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {metadata.tags.map((tag, idx) => (
                <span
                  key={`${tag}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 dark:border-sky-400/30 bg-sky-100/75 dark:bg-sky-400/12 px-2 py-0.5 text-[11px] font-mono text-sky-900 dark:text-sky-200"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(idx)}
                    aria-label={`Remove tag ${tag}`}
                    className="rounded-sm text-sky-600 dark:text-sky-300 hover:text-[#0f172a] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-[#64748b] dark:text-[#9c9c9d] italic">
              No tags yet. Press Ctrl+G to auto-generate or type keywords above.
            </p>
          )}
        </div>

        {/* 1-5 Star Rating Selector (Image EXIF only) */}
        {mediaMode === "image" && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc] dark:bg-white/[0.03] px-3.5 py-2.5">
            <div>
              <p className="text-xs font-medium text-[#0f172a] dark:text-white">
                Windows Star Rating
              </p>
              <p className="text-[10px] font-mono text-[#64748b] dark:text-[#9c9c9d]">
                Rating (0x4746) &amp; RatingPercent (0x4749)
              </p>
            </div>
            <div
              className="flex items-center gap-1 shrink-0"
              role="radiogroup"
              aria-label="Star rating"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= metadata.rating;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={metadata.rating === star}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    onClick={() =>
                      onMetadataChange((prev) => ({ ...prev, rating: star }))
                    }
                    className="p-1 rounded-md hover:bg-sky-100/70 dark:hover:bg-sky-400/15 transition-colors cursor-pointer"
                  >
                    <Star
                      className={`h-4 w-4 transition-colors ${
                        active
                          ? "fill-sky-500 text-sky-500 dark:fill-sky-400 dark:text-sky-400"
                          : "text-[#cbd5e1] dark:text-white/20 hover:text-sky-400/60"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Step Footer Navigation */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={onBackToUpload}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] dark:border-white/12 bg-white dark:bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#475569] dark:text-[#9c9c9d] hover:text-[#0f172a] dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Upload
        </button>
        <button
          type="button"
          onClick={onProceedToExport}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 dark:bg-sky-400 px-4 py-2 text-xs font-semibold text-white dark:text-[#07080a] hover:bg-sky-700 dark:hover:bg-sky-300 transition-colors cursor-pointer"
        >
          {mediaMode === "video"
            ? "Preview Container & Export"
            : "Preview Windows EXIF & Export"}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
