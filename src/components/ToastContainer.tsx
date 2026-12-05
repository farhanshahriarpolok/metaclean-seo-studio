"use client";

import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type { ToastItem } from "@/lib/types";

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 xl:bottom-16 right-5 z-50 flex flex-col gap-2.5 max-w-md w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((toast) => {
        const styles =
          toast.variant === "success"
            ? "border-sky-300 dark:border-sky-400/40 bg-white/90 dark:bg-[rgba(12,16,23,0.92)] text-[#0f172a] dark:text-white shadow-[0_12px_36px_rgba(2,132,199,0.16)]"
            : toast.variant === "error"
            ? "border-slate-300 dark:border-white/25 bg-white/95 dark:bg-[rgba(12,16,23,0.95)] text-[#0f172a] dark:text-white shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
            : "border-[#e2e8f0] dark:border-sky-400/25 bg-white/90 dark:bg-[rgba(12,16,23,0.9)] text-[#0f172a] dark:text-white shadow-[0_12px_32px_rgba(2,132,199,0.12)]";

        const Icon =
          toast.variant === "success"
            ? CheckCircle2
            : toast.variant === "error"
            ? AlertCircle
            : Info;

        const iconColor =
          toast.variant === "success"
            ? "text-sky-600 dark:text-sky-400"
            : toast.variant === "error"
            ? "text-[#0f172a] dark:text-sky-200"
            : "text-sky-500 dark:text-sky-300";

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 backdrop-blur-xl transition-all ${styles}`}
          >
            <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#9c9c9d] leading-relaxed break-words">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-[#475569] dark:text-[#9c9c9d] hover:bg-sky-50 dark:hover:bg-white/10 hover:text-[#0f172a] dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
