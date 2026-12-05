"use client";

import { Monitor, Star, ShieldCheck } from "lucide-react";
import type { SeoMetadata } from "@/lib/types";

interface WindowsDetailsPreviewProps {
  metadata: SeoMetadata;
}

export function WindowsDetailsPreview({
  metadata,
}: WindowsDetailsPreviewProps) {
  const safeFilename = metadata.filename.trim()
    ? metadata.filename.trim().endsWith(".jpg")
      ? metadata.filename.trim()
      : `${metadata.filename.trim()}.jpg`
    : "clean-seo-image.jpg";

  const rows: Array<{
    label: string;
    exifTag: string;
    value: React.ReactNode;
  }> = [
    {
      label: "Title",
      exifTag: "XPTitle · 0x9C9B",
      value: metadata.title.trim() ? (
        <span className="font-mono break-words">{metadata.title.trim()}</span>
      ) : (
        <span className="font-mono italic text-[#94a3b8] dark:text-[#64748b]">
          Not set
        </span>
      ),
    },
    {
      label: "Subject",
      exifTag: "XPSubject · 0x9C9F",
      value: metadata.subject.trim() ? (
        <span className="font-mono break-words">{metadata.subject.trim()}</span>
      ) : (
        <span className="font-mono italic text-[#94a3b8] dark:text-[#64748b]">
          Not set
        </span>
      ),
    },
    {
      label: "Rating",
      exifTag: "Rating · 0x4746",
      value: (
        <span
          className="inline-flex items-center gap-0.5"
          aria-label={`${metadata.rating} out of 5 stars`}
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`h-3.5 w-3.5 ${
                star <= metadata.rating
                  ? "fill-sky-500 text-sky-500 dark:fill-sky-400 dark:text-sky-400"
                  : "text-[#cbd5e1] dark:text-white/15"
              }`}
            />
          ))}
          <span className="ml-1.5 text-[11px] font-mono text-[#475569] dark:text-[#9c9c9d]">
            ({metadata.rating}/5)
          </span>
        </span>
      ),
    },
    {
      label: "Tags",
      exifTag: "XPKeywords · 0x9C9E",
      value:
        metadata.tags.length > 0 ? (
          <span className="font-mono break-words">
            {metadata.tags.join("; ")}
          </span>
        ) : (
          <span className="font-mono italic text-[#94a3b8] dark:text-[#64748b]">
            No tags added
          </span>
        ),
    },
    {
      label: "Comments",
      exifTag: "XPComment · 0x9C9C",
      value: metadata.description.trim() ? (
        <span className="font-mono break-words">
          {metadata.description.trim()}
        </span>
      ) : (
        <span className="font-mono italic text-[#94a3b8] dark:text-[#64748b]">
          Not set
        </span>
      ),
    },
    {
      label: "Authors",
      exifTag: "XPAuthor · 0x9C9D",
      value: metadata.author.trim() ? (
        <span className="font-mono break-words">{metadata.author.trim()}</span>
      ) : (
        <span className="font-mono italic text-[#94a3b8] dark:text-[#64748b]">
          Not set
        </span>
      ),
    },
  ];

  return (
    <section className="rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc]/80 dark:bg-white/[0.03] overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-[#e2e8f0] dark:border-white/10 bg-white/70 dark:bg-white/[0.02] px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <h3 className="text-xs font-semibold tracking-tight text-[#0f172a] dark:text-white truncate">
            Windows Properties &rarr; Details Preview
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 dark:border-sky-400/30 bg-sky-100/80 dark:bg-sky-400/12 px-2 py-0.5 text-[10px] font-mono font-medium text-sky-700 dark:text-sky-300 shrink-0">
          <ShieldCheck className="h-3 w-3" />
          UTF-16LE Native
        </span>
      </div>

      <div className="px-4 py-3 space-y-2">
        <div className="flex items-center justify-between gap-3 text-[11px] pb-2 border-b border-[#e2e8f0] dark:border-white/10">
          <span className="font-medium text-[#475569] dark:text-[#9c9c9d] shrink-0">
            Output Filename
          </span>
          <span className="font-mono font-medium text-sky-600 dark:text-sky-300 truncate max-w-[70%]">
            {safeFilename}
          </span>
        </div>

        <div className="divide-y divide-[#e2e8f0] dark:divide-white/[0.07]">
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 sm:grid-cols-[152px_1fr] gap-1 sm:gap-3 py-2 text-xs items-start"
            >
              <div className="flex sm:flex-col items-baseline sm:items-start gap-2 sm:gap-0.5">
                <span className="font-medium text-[#0f172a] dark:text-white">
                  {row.label}
                </span>
                <span className="text-[10px] font-mono text-[#64748b] dark:text-[#9c9c9d]">
                  {row.exifTag}
                </span>
              </div>
              <div className="text-[#0f172a] dark:text-slate-100 leading-relaxed min-w-0">
                {row.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
