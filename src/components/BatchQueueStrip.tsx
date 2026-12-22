"use client";

import { Film, Plus, Trash2, X, Loader2 } from "lucide-react";
import type { BatchItem, BatchItemStatus } from "@/lib/types";

interface BatchQueueStripProps {
  items: BatchItem[];
  activeItemId: string | null;
  onSelectItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onAddMore: () => void;
  onClearAll: () => void;
}

const STATUS_LABEL: Record<BatchItemStatus, string> = {
  idle: "Pending",
  "generating-ai": "AI...",
  "ai-ready": "AI Ready",
  cleaning: "Cleaning...",
  done: "Cleaned",
  error: "Error",
};

export function BatchQueueStrip({
  items,
  activeItemId,
  onSelectItem,
  onRemoveItem,
  onAddMore,
  onClearAll,
}: BatchQueueStripProps) {
  if (items.length <= 1) return null;

  const aiReadyCount = items.filter(
    (item) => item.status === "ai-ready" || item.status === "done"
  ).length;
  const cleanedCount = items.filter((item) => item.status === "done").length;

  return (
    <div className="border-b border-[#e2e8f0] dark:border-white/[0.08] bg-[#f8fafc]/65 dark:bg-white/[0.02] px-4 py-3">
      {/* Top Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 dark:border-sky-400/30 bg-sky-100/80 dark:bg-sky-400/12 px-2.5 py-0.5 text-[11px] font-mono font-medium text-sky-800 dark:text-sky-200">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
            {items.length} files queued
            {aiReadyCount > 0 ? ` · ${aiReadyCount} AI-ready` : ""}
            {cleanedCount > 0 ? ` · ${cleanedCount} cleaned` : ""}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onAddMore}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 dark:border-sky-400/30 bg-sky-50 dark:bg-sky-400/12 px-2.5 py-1 text-[11px] font-medium text-sky-700 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-400/20 transition-colors cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            Add More
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] dark:border-white/12 bg-white dark:bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#475569] dark:text-[#9c9c9d] hover:text-[#0f172a] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
            Clear All
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Queue Strip */}
      <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
        {items.map((item) => {
          const isActive = item.id === activeItemId;
          const isBusy =
            item.status === "generating-ai" || item.status === "cleaning";

          const badgeClass =
            item.status === "done" || item.status === "ai-ready"
              ? "bg-sky-100 dark:bg-sky-400/20 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-400/35"
              : item.status === "error"
              ? "bg-slate-200/80 dark:bg-white/10 text-[#0f172a] dark:text-white border-slate-300 dark:border-white/25"
              : isBusy
              ? "bg-sky-50 dark:bg-sky-400/12 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-400/30"
              : "bg-slate-100 dark:bg-white/[0.06] text-[#64748b] dark:text-[#9c9c9d] border-transparent";

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectItem(item.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectItem(item.id);
                }
              }}
              title={item.errorMessage || item.name}
              className={`group relative flex items-center gap-2.5 rounded-xl border px-2.5 py-2 min-w-[200px] max-w-[230px] shrink-0 transition-all cursor-pointer focus:outline-none ${
                isActive
                  ? "border-sky-400 dark:border-sky-400/60 bg-white dark:bg-sky-400/[0.09] shadow-sm ring-1 ring-sky-400/30"
                  : "border-[#e2e8f0] dark:border-white/10 bg-white/80 dark:bg-white/[0.03] hover:border-sky-300 dark:hover:border-sky-400/35"
              }`}
            >
              {/* Thumbnail */}
              {item.mediaType === "video" ? (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-200 dark:border-sky-400/30 bg-sky-50 dark:bg-sky-400/12 text-sky-600 dark:text-sky-300">
                  <Film className="h-4 w-4" />
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={item.previewUrl}
                  alt={item.name}
                  className="h-9 w-9 shrink-0 rounded-lg border border-[#e2e8f0] dark:border-white/12 object-cover bg-black/15"
                />
              )}

              {/* Name & Status */}
              <div className="min-w-0 flex-1 pr-4">
                <p className="text-[11px] font-mono font-medium text-[#0f172a] dark:text-white truncate">
                  {item.name}
                </p>
                <span
                  className={`mt-1 inline-flex items-center gap-1 rounded border px-1.5 py-0.2 text-[9px] font-mono font-medium ${badgeClass}`}
                >
                  {isBusy && <Loader2 className="h-2.5 w-2.5 animate-spin" />}
                  {STATUS_LABEL[item.status]}
                </span>
              </div>

              {/* Remove Button */}
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveItem(item.id);
                }}
                className="absolute top-1.5 right-1.5 rounded-md p-0.5 text-[#64748b] dark:text-[#9c9c9d] opacity-70 hover:opacity-100 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#0f172a] dark:hover:text-white transition-all cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
