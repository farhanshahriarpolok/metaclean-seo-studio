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
            ? "border-emerald-500/40 bg-zinc-900/95 text-emerald-100"
            : toast.variant === "error"
            ? "border-rose-500/40 bg-zinc-900/95 text-rose-100"
            : "border-indigo-500/40 bg-zinc-900/95 text-indigo-100";

        const Icon =
          toast.variant === "success"
            ? CheckCircle2
            : toast.variant === "error"
            ? AlertTriangle
            : Info;

        const iconColor =
          toast.variant === "success"
            ? "text-emerald-400"
            : toast.variant === "error"
            ? "text-rose-400"
            : "text-indigo-400";

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all ${styles}`}
          >
            <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-zinc-400 leading-relaxed break-words">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
