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

  return (
    <div className="flex flex-col gap-5">
      {/* 1. AI Auto-Metadata Generator Card */}
      <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-b from-indigo-950/35 to-zinc-900/75 p-5 shadow-xl">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              AI Auto SEO Metadata Generator
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Powered by Gemini 2.5 Flash Vision — analyzes your image &amp; writes
              SEO-ready metadata
            </p>
          </div>
          <span className="hidden sm:inline-flex items-center rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-mono text-indigo-300">
            gemini-2.5-flash
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
          <div>
            <label
              htmlFor="target-keyword"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Target Keyword / Niche{" "}
              <span className="text-zinc-500 font-normal">(optional)</span>
            </label>
            <input
              id="target-keyword"
              type="text"
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="e.g. minimalist desk setup, organic coffee"
              className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950/80 px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 transition-all"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-1.5">
              Platform Preset
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-1">
              {PLATFORM_PRESETS.map((option) => {
                const isActive = preset === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onPresetChange(option.id)}
                    className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition-all cursor-pointer ${
                      isActive
                        ? "bg-indigo-500 text-white shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>
            {activePresetInfo && (
              <p className="mt-1 text-[11px] text-zinc-500">
                {activePresetInfo.description}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onGenerateWithAi}
          disabled={!hasImage || isGenerating}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-400 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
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
      <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-emerald-400" />
            SEO Metadata Editor
          </h2>
          <span className="text-[11px] text-zinc-500">
            All fields editable before export
          </span>
        </div>

        {/* SEO Filename + Author */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="seo-filename"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              SEO Filename
            </label>
            <div className="relative">
              <FileEdit className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 pl-9 pr-3 py-2 text-xs font-mono text-emerald-300 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="seo-author"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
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
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        {/* Title & Subject */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="seo-title"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Title <span className="text-zinc-500 font-normal">(Windows Title)</span>
            </label>
            <input
              id="seo-title"
              type="text"
              value={metadata.title}
              onChange={(e) =>
                onMetadataChange((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Modern Minimalist Home Office Desk Setup"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="seo-subject"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Subject{" "}
              <span className="text-zinc-500 font-normal">(Windows Subject)</span>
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
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        {/* Description / Comments */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="seo-description"
              className="text-xs font-medium text-zinc-300"
            >
              Description / Comments{" "}
              <span className="text-zinc-500 font-normal">
                (Windows Comments &amp; ImageDescription)
              </span>
            </label>
            <span className="text-[11px] font-mono text-zinc-500">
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
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-y"
          />
        </div>

        {/* Tags / Keywords Chips */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="seo-tag-input"
              className="text-xs font-medium text-zinc-300 flex items-center gap-1.5"
            >
              <Tag className="h-3.5 w-3.5 text-zinc-400" />
              SEO Tags / Keywords
            </label>
            <span
              className={`text-[11px] font-mono ${
                metadata.tags.length >= 8 && metadata.tags.length <= 12
                  ? "text-emerald-400"
                  : "text-zinc-500"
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
              className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <button
              type="button"
              onClick={() => addTagsFromInput(tagInput)}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700 transition-colors cursor-pointer"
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
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-800/80 px-2.5 py-1 text-xs text-zinc-200"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(idx)}
                    aria-label={`Remove tag ${tag}`}
                    className="rounded-sm text-zinc-400 hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-zinc-500 italic">
              No tags yet. Use AI Auto-Generate or type keywords above.
            </p>
          )}
        </div>

        {/* 1-5 Star Rating Selector */}
        <div className="flex items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-2.5">
          <div>
            <p className="text-xs font-medium text-zinc-300">
              Windows Star Rating
            </p>
            <p className="text-[11px] text-zinc-500">
              Writes Rating (0x4746) &amp; RatingPercent (0x4749)
            </p>
          </div>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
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
                  className="p-1 rounded-md hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 transition-colors ${
                      active
                        ? "fill-amber-400 text-amber-400"
                        : "text-zinc-700 hover:text-zinc-500"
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
        className="w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-emerald-500 px-5 py-3.5 text-sm font-semibold text-zinc-950 shadow-xl shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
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
