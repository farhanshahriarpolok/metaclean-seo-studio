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
      value: metadata.title.trim() || (
        <span className="italic text-zinc-500">Not set</span>
      ),
    },
    {
      label: "Subject",
      exifTag: "XPSubject",
      value: metadata.subject.trim() || (
        <span className="italic text-zinc-500">Not set</span>
      ),
    },
    {
      label: "Rating",
      exifTag: "Rating",
      value: (
        <span className="inline-flex items-center gap-0.5" aria-label={`${metadata.rating} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`h-3.5 w-3.5 ${
                star <= metadata.rating
                  ? "fill-amber-400 text-amber-400"
                  : "text-zinc-700"
              }`}
            />
          ))}
          <span className="ml-1.5 text-[11px] font-mono text-zinc-400">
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
          <span className="break-words">{metadata.tags.join("; ")}</span>
        ) : (
          <span className="italic text-zinc-500">No tags added</span>
        ),
    },
    {
      label: "Comments",
      exifTag: "XPComment",
      value: metadata.description.trim() || (
        <span className="italic text-zinc-500">Not set</span>
      ),
    },
    {
      label: "Authors",
      exifTag: "XPAuthor",
      value: metadata.author.trim() || (
        <span className="italic text-zinc-500">Not set</span>
      ),
    },
  ];

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/70 overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-900 px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Monitor className="h-4 w-4 text-sky-400 shrink-0" />
          <h3 className="text-xs font-semibold tracking-wide text-zinc-200 truncate">
            Windows Properties &rarr; Details Preview
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-medium text-emerald-300 shrink-0">
          <ShieldCheck className="h-3 w-3" />
          UTF-16LE Native
        </span>
      </div>

      <div className="px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] text-zinc-400 pb-2 border-b border-zinc-800/70">
          <span className="font-medium text-zinc-300">Output Filename</span>
          <span className="font-mono text-emerald-300 truncate max-w-[70%]">
            {safeFilename}
          </span>
        </div>

        <div className="divide-y divide-zinc-800/60">
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[108px_1fr] gap-3 py-1.5 text-xs items-start"
            >
              <div className="flex flex-col">
                <span className="font-medium text-zinc-400">{row.label}</span>
                <span className="text-[10px] font-mono text-zinc-600">
                  {row.exifTag}
                </span>
              </div>
              <div className="text-zinc-200 leading-relaxed min-w-0">
                {row.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
