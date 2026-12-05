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
      exifTag: "XPTitle",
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
      exifTag: "XPSubject",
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
      exifTag: "Rating",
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
                  ? "fill-amber-400 text-amber-400"
                  : "text-[#cbd5e1] dark:text-[#334155]"
              }`}
            />
          ))}
          <span className="ml-1.5 text-[11px] font-mono text-[#64748b] dark:text-[#94a3b8]">
            ({metadata.rating}/5)
          </span>
        </span>
      ),
    },
    {
      label: "Tags",
      exifTag: "XPKeywords",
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
      exifTag: "XPComment",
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
      exifTag: "XPAuthor",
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
    <section className="rounded-xl border border-[#e2e8f0] dark:border-[#1f2937] bg-white dark:bg-[#111827] overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-[#e2e8f0] dark:border-[#1f2937] bg-[#f8fafc] dark:bg-[#0b0f17] px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <h3 className="text-xs font-semibold tracking-tight text-[#0f172a] dark:text-[#f8fafc] truncate">
            Windows Properties &rarr; Details Preview
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 dark:border-sky-400/35 bg-sky-100 dark:bg-sky-400/12 px-2 py-0.5 text-[10px] font-mono font-medium text-sky-700 dark:text-sky-300 shrink-0">
          <ShieldCheck className="h-3 w-3" />
          UTF-16LE Native
        </span>
      </div>

      <div className="px-4 py-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-3 text-[11px] pb-2.5 border-b border-[#e2e8f0] dark:border-[#1f2937]">
          <span className="font-medium text-[#64748b] dark:text-[#94a3b8] shrink-0">
            Output Filename
          </span>
          <span className="font-mono font-medium text-sky-600 dark:text-sky-400 truncate max-w-[70%]">
            {safeFilename}
          </span>
        </div>

        <div className="divide-y divide-[#e2e8f0] dark:divide-[#1f2937]">
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[112px_1fr] gap-3 py-2 text-xs items-start"
            >
              <div className="flex flex-col">
                <span className="font-medium text-[#0f172a] dark:text-[#f8fafc]">
                  {row.label}
                </span>
                <span className="text-[10px] font-mono text-[#64748b] dark:text-[#94a3b8]">
                  {row.exifTag}
                </span>
              </div>
              <div className="text-[#0f172a] dark:text-[#f8fafc] leading-relaxed min-w-0">
                {row.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
