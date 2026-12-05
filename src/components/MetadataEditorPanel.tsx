"use client";

import { useState } from "react";
import {
  Sparkles,
  Loader2,
  Download,
  Tag,
  Plus,
  X,
  Star,
  SlidersHorizontal,
  FileEdit,
} from "lucide-react";
import {
  PLATFORM_PRESETS,
  type PlatformPreset,
  type SeoMetadata,
} from "@/lib/types";
import { WindowsDetailsPreview } from "./WindowsDetailsPreview";

interface MetadataEditorPanelProps {
  hasImage: boolean;
  keyword: string;
  onKeywordChange: (value: string) => void;
  preset: PlatformPreset;
  onPresetChange: (preset: PlatformPreset) => void;
  metadata: SeoMetadata;
  onMetadataChange: (updater: (prev: SeoMetadata) => SeoMetadata) => void;
  isGenerating: boolean;
  isDownloading: boolean;
  onGenerateWithAi: () => void;
  onDownloadCleanImage: () => void;
}

export function MetadataEditorPanel({
  hasImage,
  keyword,
  onKeywordChange,
  preset,
  onPresetChange,
  metadata,
  onMetadataChange,
  isGenerating,
  isDownloading,
  onGenerateWithAi,
  onDownloadCleanImage,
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
    "w-full rounded-[10px] border border-[#e2e8f0] dark:border-[#1f2937] bg-[#f8fafc] dark:bg-[#0b0f17] px-3.5 py-2 text-xs text-[#0f172a] dark:text-[#f8fafc] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] focus:border-sky-500 dark:focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:focus:ring-sky-400/20 transition-colors";

  return (
    <div className="flex flex-col gap-5">
      {/* 1. AI Auto-Metadata Generator Card */}
      <section className="rounded-xl border border-sky-200 dark:border-sky-400/35 bg-white dark:bg-[#111827] p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
              AI Auto SEO Metadata Generator
            </h2>
            <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
              Powered by Gemini 2.5 Flash Vision — analyzes your image &amp;
              writes SEO-ready metadata
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center rounded-md border border-sky-200 dark:border-sky-400/35 bg-sky-100 dark:bg-sky-400/12 px-2.5 py-0.5 text-[10px] font-mono font-medium text-sky-700 dark:text-sky-300 shrink-0">
            gemini-2.5-flash
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
          <div>
            <label
              htmlFor="target-keyword"
              className="block text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] mb-1.5"
            >
              Target Keyword / Niche{" "}
              <span className="text-[#64748b] dark:text-[#94a3b8] font-normal">
                (optional)
              </span>
            </label>
            <input
              id="target-keyword"
              type="text"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="e.g. minimalist desk setup, organic coffee"
              className={inputBaseClass}
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] mb-1.5">
              Platform Preset
            </span>
            <div className="grid grid-cols-3 gap-1 rounded-[10px] border border-[#e2e8f0] dark:border-[#1f2937] bg-[#f8fafc] dark:bg-[#0b0f17] p-1">
              {PLATFORM_PRESETS.map((option) => {
                const isActive = preset === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onPresetChange(option.id)}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-sky-100 dark:bg-sky-400/12 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-400/35"
                        : "text-[#64748b] dark:text-[#94a3b8] border border-transparent hover:text-[#0f172a] dark:hover:text-[#f8fafc] hover:bg-white dark:hover:bg-[#111827]"
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>
            {activePresetInfo && (
              <p className="mt-1.5 text-[11px] text-[#64748b] dark:text-[#94a3b8]">
                {activePresetInfo.description}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onGenerateWithAi}
          disabled={!hasImage || isGenerating}
          className="w-full inline-flex items-center justify-center gap-2 rounded-[10px] bg-sky-600 dark:bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white dark:text-[#0b0f17] hover:bg-sky-700 dark:hover:bg-sky-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing Image with Gemini Vision...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Auto-Generate with AI
            </>
          )}
        </button>
      </section>

      {/* 2. Manual Metadata Editor Card */}
      <section className="rounded-xl border border-[#e2e8f0] dark:border-[#1f2937] bg-white dark:bg-[#111827] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc] flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
            SEO Metadata Editor
          </h2>
          <span className="text-[11px] text-[#64748b] dark:text-[#94a3b8]">
            All fields editable before export
          </span>
        </div>

        {/* SEO Filename + Author */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="seo-filename"
              className="block text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] mb-1.5"
            >
              SEO Filename
            </label>
            <div className="relative">
              <FileEdit className="h-3.5 w-3.5 text-[#64748b] dark:text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                placeholder="modern-minimalist-workspace.jpg"
                className="w-full rounded-[10px] border border-[#e2e8f0] dark:border-[#1f2937] bg-[#f8fafc] dark:bg-[#0b0f17] pl-9 pr-3 py-2 text-xs font-mono text-sky-700 dark:text-sky-400 placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] focus:border-sky-500 dark:focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:focus:ring-sky-400/20 transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="seo-author"
              className="block text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] mb-1.5"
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

        {/* Title & Subject */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="seo-title"
              className="block text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] mb-1.5"
            >
              Title{" "}
              <span className="text-[#64748b] dark:text-[#94a3b8] font-normal">
                (Windows Title)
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
              className="block text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] mb-1.5"
            >
              Subject{" "}
              <span className="text-[#64748b] dark:text-[#94a3b8] font-normal">
                (Windows Subject)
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

        {/* Description / Comments */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="seo-description"
              className="text-xs font-medium text-[#0f172a] dark:text-[#f8fafc]"
            >
              Description / Comments{" "}
              <span className="text-[#64748b] dark:text-[#94a3b8] font-normal">
                (Windows Comments &amp; ImageDescription)
              </span>
            </label>
            <span className="text-[11px] font-mono text-[#64748b] dark:text-[#94a3b8] shrink-0">
              {metadata.description.length} chars
            </span>
          </div>
          <textarea
            id="seo-description"
            rows={3}
            value={metadata.description}
            onChange={(e) =>
              onMetadataChange((prev) => ({
                ...prev,
                description: e.target.value,
              }))
            }
            placeholder="Write a clear, natural SEO description summarizing the visual subject and context..."
            className={`${inputBaseClass} py-2.5 resize-y`}
          />
        </div>

        {/* Tags / Keywords Chips */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="seo-tag-input"
              className="text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] flex items-center gap-1.5"
            >
              <Tag className="h-3.5 w-3.5 text-[#64748b] dark:text-[#94a3b8]" />
              SEO Tags / Keywords
            </label>
            <span
              className={`text-[11px] font-mono ${
                metadata.tags.length >= 8 && metadata.tags.length <= 12
                  ? "text-sky-600 dark:text-sky-400 font-medium"
                  : "text-[#64748b] dark:text-[#94a3b8]"
              }`}
            >
              {metadata.tags.length} tags (target 8–12)
            </span>
          </div>

          <div className="flex gap-2 mb-2.5">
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
              placeholder="Type a keyword and press Enter (or paste comma-separated tags)"
              className={`flex-1 ${inputBaseClass}`}
            />
            <button
              type="button"
              onClick={() => addTagsFromInput(tagInput)}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[#e2e8f0] dark:border-[#1f2937] bg-white dark:bg-[#0b0f17] px-3 py-2 text-xs font-medium text-[#0f172a] dark:text-[#f8fafc] hover:border-sky-300 dark:hover:border-sky-400/40 hover:bg-sky-50 dark:hover:bg-sky-400/12 hover:text-sky-700 dark:hover:text-sky-300 transition-colors cursor-pointer shrink-0"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-400/35 bg-sky-100/70 dark:bg-sky-400/12 px-2.5 py-1 text-xs font-medium text-sky-900 dark:text-sky-200"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(idx)}
                    aria-label={`Remove tag ${tag}`}
                    className="rounded-sm text-sky-600 dark:text-sky-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-[#64748b] dark:text-[#94a3b8] italic">
              No tags yet. Use AI Auto-Generate or type keywords above.
            </p>
          )}
        </div>

        {/* 1-5 Star Rating Selector */}
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#e2e8f0] dark:border-[#1f2937] bg-[#f8fafc] dark:bg-[#0b0f17] px-3.5 py-2.5">
          <div>
            <p className="text-xs font-medium text-[#0f172a] dark:text-[#f8fafc]">
              Windows Star Rating
            </p>
            <p className="text-[11px] font-mono text-[#64748b] dark:text-[#94a3b8]">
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
                  className="p-1 rounded-md hover:bg-[#e2e8f0]/70 dark:hover:bg-[#1f2937] transition-colors cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 transition-colors ${
                      active
                        ? "fill-amber-400 text-amber-400"
                        : "text-[#cbd5e1] dark:text-[#334155] hover:text-[#94a3b8]"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Windows Properties -> Details Live Preview */}
      <WindowsDetailsPreview metadata={metadata} />

      {/* 4. Primary Export CTA */}
      <button
        type="button"
        onClick={onDownloadCleanImage}
        disabled={!hasImage || isDownloading}
        className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-sky-600 dark:bg-sky-500 px-5 py-3.5 text-sm font-semibold text-white dark:text-[#0b0f17] hover:bg-sky-700 dark:hover:bg-sky-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        {isDownloading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Stripping Metadata &amp; Injecting Windows EXIF...
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            Download Clean SEO Image
          </>
        )}
      </button>
    </div>
  );
}
