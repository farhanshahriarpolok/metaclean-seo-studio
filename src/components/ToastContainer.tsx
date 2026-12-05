"use client";

import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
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
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-md w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((toast) => {
        const styles =
          toast.variant === "success"
            ? "border-emerald-300 dark:border-emerald-500/40 bg-white dark:bg-[#111827] text-[#0f172a] dark:text-[#f8fafc]"
            : toast.variant === "error"
            ? "border-rose-300 dark:border-rose-500/40 bg-white dark:bg-[#111827] text-[#0f172a] dark:text-[#f8fafc]"
            : "border-sky-200 dark:border-sky-400/35 bg-white dark:bg-[#111827] text-[#0f172a] dark:text-[#f8fafc]";

        const Icon =
          toast.variant === "success"
            ? CheckCircle2
            : toast.variant === "error"
            ? AlertTriangle
            : Info;

        const iconColor =
          toast.variant === "success"
            ? "text-emerald-600 dark:text-emerald-400"
            : toast.variant === "error"
            ? "text-rose-600 dark:text-rose-400"
            : "text-sky-600 dark:text-sky-400";

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg transition-colors ${styles}`}
          >
            <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[#64748b] dark:text-[#94a3b8] leading-relaxed break-words">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-[#64748b] dark:text-[#94a3b8] hover:bg-[#f1f5f9] dark:hover:bg-[#1f2937] hover:text-[#0f172a] dark:hover:text-[#f8fafc] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
