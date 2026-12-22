"use client";

import { Monitor, Star, ShieldCheck } from "lucide-react";
import type { MediaMode, SeoMetadata } from "@/lib/types";
import type { VideoContainer } from "@/lib/videoClean";

interface WindowsDetailsPreviewProps {
  metadata: SeoMetadata;
  mediaMode?: MediaMode;
  videoContainer?: VideoContainer;
}

export function WindowsDetailsPreview({
  metadata,
  mediaMode = "image",
  videoContainer = "mp4",
}: WindowsDetailsPreviewProps) {
  const isVideo = mediaMode === "video";
  const isWebm = isVideo && videoContainer === "webm";

  const defaultName = isVideo
    ? `clean-seo-video.${videoContainer}`
    : "clean-seo-image.jpg";
  const expectedExt = isVideo ? `.${videoContainer}` : ".jpg";

  const safeFilename = metadata.filename.trim()
    ? metadata.filename.trim().toLowerCase().endsWith(expectedExt)
      ? metadata.filename.trim()
      : `${metadata.filename.trim().replace(/\.[^/.]+$/, "")}${expectedExt}`
    : defaultName;

  const rows: Array<{
    label: string;
    exifTag: string;
    value: React.ReactNode;
  }> = [
    {
      label: "Title",
      exifTag: isWebm
        ? "Stripped (EBML Void)"
        : isVideo
        ? "MP4 Atom · ©nam"
        : "XPTitle · 0x9C9B",
      value: isWebm ? (
        <span className="font-mono italic text-[#64748b] dark:text-[#9c9c9d]">
          Scrubbed clean (WebM zero-metadata export)
        </span>
      ) : metadata.title.trim() ? (
        <span className="font-mono break-words">{metadata.title.trim()}</span>
      ) : (
        <span className="font-mono italic text-[#94a3b8] dark:text-[#64748b]">
          Not set
        </span>
      ),
    },
    {
      label: isVideo ? "Genre / Subject" : "Subject",
      exifTag: isWebm
        ? "Stripped"
        : isVideo
        ? "MP4 Atom · ©gen"
        : "XPSubject · 0x9C9F",
      value: isWebm ? (
        <span className="font-mono italic text-[#64748b] dark:text-[#9c9c9d]">
          Scrubbed clean
        </span>
      ) : metadata.subject.trim() ? (
        <span className="font-mono break-words">{metadata.subject.trim()}</span>
      ) : (
        <span className="font-mono italic text-[#94a3b8] dark:text-[#64748b]">
          Not set
        </span>
      ),
    },
    ...(!isVideo
      ? [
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
        ]
      : []),
    {
      label: "Tags",
      exifTag: isWebm
        ? "Stripped (Tags Void)"
        : isVideo
        ? "MP4 Atom · keyw"
        : "XPKeywords · 0x9C9E",
      value: isWebm ? (
        <span className="font-mono italic text-[#64748b] dark:text-[#9c9c9d]">
          Scrubbed clean
        </span>
      ) : metadata.tags.length > 0 ? (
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
      exifTag: isWebm
        ? "Stripped"
        : isVideo
        ? "MP4 Atom · ©cmt"
        : "XPComment · 0x9C9C",
      value: isWebm ? (
        <span className="font-mono italic text-[#64748b] dark:text-[#9c9c9d]">
          Scrubbed clean
        </span>
      ) : metadata.description.trim() ? (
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
      exifTag: isWebm
        ? "Stripped (MuxingApp Void)"
        : isVideo
        ? "MP4 Atom · ©ART"
        : "XPAuthor · 0x9C9D",
      value: isWebm ? (
        <span className="font-mono italic text-[#64748b] dark:text-[#9c9c9d]">
          Scrubbed clean
        </span>
      ) : metadata.author.trim() ? (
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
            {isVideo
              ? `Windows Properties → Details (${videoContainer.toUpperCase()} Container)`
              : "Windows Properties → Details Preview"}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 dark:border-sky-400/30 bg-sky-100/80 dark:bg-sky-400/12 px-2 py-0.5 text-[10px] font-mono font-medium text-sky-700 dark:text-sky-300 shrink-0">
          <ShieldCheck className="h-3 w-3" />
          {isWebm
            ? "EBML Void Scrub"
            : isVideo
            ? "ISOBMFF ilst"
            : "UTF-16LE Native"}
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
              className="grid grid-cols-1 sm:grid-cols-[168px_1fr] gap-1 sm:gap-3 py-2 text-xs items-start"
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
