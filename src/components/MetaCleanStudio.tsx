"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Sparkles, Layers } from "lucide-react";
import { inspectImageMetadata } from "@/lib/inspectImage";
import {
  ALLOWED_MIME_TYPES,
  DEFAULT_SEO_METADATA,
  MAX_FILE_SIZE_BYTES,
  type PlatformPreset,
  type SeoMetadata,
  type ToastItem,
  type ToastVariant,
  type UploadedImageInfo,
} from "@/lib/types";
import { UploadInspectionPanel } from "./UploadInspectionPanel";
import { MetadataEditorPanel } from "./MetadataEditorPanel";
import { ToastContainer } from "./ToastContainer";

function deriveFallbackFilename(originalName: string): string {
  const base = originalName
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "clean-seo-image"}.jpg`;
}

export function MetaCleanStudio() {
  const [image, setImage] = useState<UploadedImageInfo | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [preset, setPreset] = useState<PlatformPreset>("general-seo");
  const [metadata, setMetadata] = useState<SeoMetadata>(DEFAULT_SEO_METADATA);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, variant, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 5500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Revoke object URL on unmount or image replacement
  useEffect(() => {
    return () => {
      if (image?.previewUrl) {
        URL.revokeObjectURL(image.previewUrl);
      }
    };
  }, [image?.previewUrl]);

  const handleFileSelected = useCallback(
    async (file: File) => {
      if (
        !ALLOWED_MIME_TYPES.includes(
          file.type as (typeof ALLOWED_MIME_TYPES)[number]
        )
      ) {
        pushToast(
          "error",
          "Unsupported file format",
          "Please upload a PNG, JPG/JPEG, or WEBP image."
        );
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        pushToast(
          "error",
          "File exceeds 15MB limit",
          "Please choose an image smaller than 15MB."
        );
        return;
      }

      setIsInspecting(true);
      const previewUrl = URL.createObjectURL(file);

      try {
        const [dimensions, inspection] = await Promise.all([
          new Promise<{ width: number; height: number }>((resolve, reject) => {
            const img = new window.Image();
            img.onload = () =>
              resolve({ width: img.naturalWidth, height: img.naturalHeight });
            img.onerror = () =>
              reject(new Error("Could not decode image dimensions."));
            img.src = previewUrl;
          }),
          inspectImageMetadata(file),
        ]);

        setImage((prev) => {
          if (prev?.previewUrl) {
            URL.revokeObjectURL(prev.previewUrl);
          }
          return {
            file,
            previewUrl,
            name: file.name,
            size: file.size,
            type: file.type,
            width: dimensions.width,
            height: dimensions.height,
            inspection,
          };
        });

        setMetadata((prev) => ({
          ...prev,
          filename: deriveFallbackFilename(file.name),
        }));

        pushToast(
          "info",
          "Image loaded & inspected",
          inspection.hasAnyMetadata
            ? inspection.summary
            : "Ready for AI SEO metadata generation or manual editing."
        );
      } catch (err) {
        URL.revokeObjectURL(previewUrl);
        pushToast(
          "error",
          "Failed to read image",
          err instanceof Error ? err.message : "The file may be corrupted."
        );
      } finally {
        setIsInspecting(false);
      }
    },
    [pushToast]
  );

  const handleClearImage = useCallback(() => {
    setImage((prev) => {
      if (prev?.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
    setMetadata(DEFAULT_SEO_METADATA);
  }, []);

  const handleGenerateWithAi = useCallback(async () => {
    if (!image) {
      pushToast("error", "Upload an image first", "Select an image before running AI metadata generation.");
      return;
    }

    setIsGenerating(true);
    try {
      const formData = new FormData();
      formData.append("file", image.file);
      formData.append("keyword", keyword);
      formData.append("preset", preset);
      formData.append("author", metadata.author);

      const response = await fetch("/api/generate-metadata", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as {
        metadata?: SeoMetadata;
        error?: string;
      };

      if (!response.ok || !data.metadata) {
        pushToast(
          "error",
          "AI Auto-Generation Unavailable",
          data.error || "Could not generate metadata. You can still edit all fields manually."
        );
        return;
      }

      setMetadata((prev) => ({
        ...data.metadata!,
        author: prev.author.trim() || data.metadata!.author,
        rating: prev.rating || data.metadata!.rating || 5,
      }));

      pushToast(
        "success",
        "SEO metadata generated",
        `Populated title, subject, description, and ${data.metadata.tags.length} SEO tags.`
      );
    } catch (err) {
      pushToast(
        "error",
        "Network error",
        err instanceof Error ? err.message : "Failed to reach /api/generate-metadata."
      );
    } finally {
      setIsGenerating(false);
    }
  }, [image, keyword, preset, metadata.author, pushToast]);

  const handleDownloadCleanImage = useCallback(async () => {
    if (!image) {
      pushToast("error", "No image selected", "Upload an image to clean and download.");
      return;
    }

    setIsDownloading(true);
    try {
      const formData = new FormData();
      formData.append("file", image.file);
      formData.append("metadata", JSON.stringify(metadata));

      const response = await fetch("/api/process-image", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let errorMessage = "Failed to process and export image.";
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errorMessage = errJson.error;
        } catch {
          // ignore JSON parse fallback
        }
        pushToast("error", "Export failed", errorMessage);
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filenameMatch = disposition.match(/filename="([^"]+)"/i);
      const downloadName = filenameMatch?.[1] || "clean-seo-image.jpg";

      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = downloadName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(downloadUrl);

      pushToast(
        "success",
        "Clean SEO image downloaded!",
        `Saved as ${downloadName} with 100% stripped AI metadata & Windows-native EXIF.`
      );
    } catch (err) {
      pushToast(
        "error",
        "Download failed",
        err instanceof Error ? err.message : "Unexpected error exporting image."
      );
    } finally {
      setIsDownloading(false);
    }
  }, [image, metadata, pushToast]);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      {/* Ambient top glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-emerald-500/8 via-indigo-500/5 to-transparent" />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-zinc-100 leading-none">
                MetaClean{" "}
                <span className="text-emerald-400">SEO Studio</span>
              </h1>
              <p className="text-[11px] text-zinc-400 mt-1 hidden sm:block">
                Strip AI/EXIF/XMP/C2PA metadata &amp; inject Windows-native SEO
                EXIF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-[11px] text-zinc-300">
              <Layers className="h-3.5 w-3.5 text-emerald-400" />
              Sharp + PiexifJS
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Gemini Vision Ready
            </span>
          </div>
        </div>
      </header>

      {/* Main 2-Column Creator Dashboard */}
      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Upload & Inspection */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <UploadInspectionPanel
              image={image}
              isInspecting={isInspecting}
              onFileSelected={handleFileSelected}
              onClearImage={handleClearImage}
            />
          </div>

          {/* Right Column: AI Generator + Manual Editor + Windows Details Preview */}
          <div className="lg:col-span-7">
            <MetadataEditorPanel
              hasImage={Boolean(image)}
              keyword={keyword}
              onKeywordChange={setKeyword}
              preset={preset}
              onPresetChange={setPreset}
              metadata={metadata}
              onMetadataChange={setMetadata}
              isGenerating={isGenerating}
              isDownloading={isDownloading}
              onGenerateWithAi={handleGenerateWithAi}
              onDownloadCleanImage={handleDownloadCleanImage}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-4 text-center text-[11px] text-zinc-500">
        MetaClean SEO Studio &mdash; Zero-retention server-side image cleaning &amp;
        Windows Explorer EXIF injection.
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
