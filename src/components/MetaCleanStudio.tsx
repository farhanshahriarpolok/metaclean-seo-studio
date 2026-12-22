"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  Loader2,
  Download,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  RefreshCw,
  Trash2,
  ShieldCheck,
  Cpu,
  Keyboard,
  Layers,
  Image as ImageIcon,
  Film,
} from "lucide-react";
import { formatFileSize, inspectImageMetadata } from "@/lib/inspectImage";
import {
  detectVideoContainer,
  extractVideoThumbnailJpeg,
  formatDuration,
  inspectVideoMetadata,
  processVideoFile,
  sanitizeVideoFilename,
} from "@/lib/videoClean";
import {
  ALLOWED_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  DEFAULT_SEO_METADATA,
  DEFAULT_VIDEO_SEO_METADATA,
  MAX_FILE_SIZE_BYTES,
  MAX_VIDEO_FILE_SIZE_BYTES,
  type MediaMode,
  type PlatformPreset,
  type SeoMetadata,
  type ToastItem,
  type ToastVariant,
  type UploadedMediaInfo,
} from "@/lib/types";
import { AuroraBackground } from "./AuroraBackground";
import { ThemeToggle } from "./ThemeToggle";
import { ToastContainer } from "./ToastContainer";
import { UploadInspectionPanel } from "./UploadInspectionPanel";
import { MetadataEditorPanel } from "./MetadataEditorPanel";
import { WindowsDetailsPreview } from "./WindowsDetailsPreview";

type StudioStep = 1 | 2 | 3;

function deriveFallbackFilename(
  originalName: string,
  ext: string = ".jpg"
): string {
  const base = originalName
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || (ext === ".jpg" ? "clean-seo-image" : "clean-seo-video")}${ext}`;
}

function isVideoFile(file: File): boolean {
  if (
    ALLOWED_VIDEO_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_VIDEO_MIME_TYPES)[number]
    )
  ) {
    return true;
  }
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith(".mp4") ||
    lower.endsWith(".mov") ||
    lower.endsWith(".webm")
  );
}

function isImageFile(file: File): boolean {
  return ALLOWED_MIME_TYPES.includes(
    file.type as (typeof ALLOWED_MIME_TYPES)[number]
  );
}

export function MetaCleanStudio() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const keywordInputRef = useRef<HTMLInputElement | null>(null);
  const studioSectionRef = useRef<HTMLElement | null>(null);

  const [mediaMode, setMediaMode] = useState<MediaMode>("image");
  const [activeStep, setActiveStep] = useState<StudioStep>(1);
  const [media, setMedia] = useState<UploadedMediaInfo | null>(null);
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

  // Revoke object URL on unmount or media replacement
  useEffect(() => {
    return () => {
      if (media?.previewUrl) {
        URL.revokeObjectURL(media.previewUrl);
      }
    };
  }, [media?.previewUrl]);

  const scrollToStudio = useCallback((focusKeyword = false) => {
    studioSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    if (focusKeyword) {
      window.setTimeout(() => {
        keywordInputRef.current?.focus({ preventScroll: true });
      }, 320);
    }
  }, []);

  const triggerFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleModeSwitch = useCallback(
    (nextMode: MediaMode) => {
      if (nextMode === mediaMode) return;
      setMediaMode(nextMode);
      setMedia((prev) => {
        if (prev?.previewUrl) {
          URL.revokeObjectURL(prev.previewUrl);
        }
        return null;
      });
      setMetadata(
        nextMode === "video" ? DEFAULT_VIDEO_SEO_METADATA : DEFAULT_SEO_METADATA
      );
      setActiveStep(1);
    },
    [mediaMode]
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      const videoDetected = isVideoFile(file);
      const imageDetected = isImageFile(file);

      if (!videoDetected && !imageDetected) {
        pushToast(
          "error",
          "Unsupported file format",
          "Upload PNG, JPG/JPEG, WEBP images or MP4, MOV, WEBM videos."
        );
        return;
      }

      if (imageDetected && file.size > MAX_FILE_SIZE_BYTES) {
        pushToast(
          "error",
          "Image exceeds 15MB limit",
          "Please choose an image smaller than 15MB."
        );
        return;
      }

      if (videoDetected && file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
        pushToast(
          "error",
          "Video exceeds 100MB limit",
          "Please choose a video smaller than 100MB."
        );
        return;
      }

      const nextKind: MediaMode = videoDetected ? "video" : "image";
      setMediaMode(nextKind);
      setIsInspecting(true);
      const previewUrl = URL.createObjectURL(file);

      try {
        if (videoDetected) {
          const container = detectVideoContainer(file);
          const [videoMeta, inspection] = await Promise.all([
            new Promise<{ width: number; height: number; duration: number }>(
              (resolve, reject) => {
                const vid = document.createElement("video");
                vid.preload = "metadata";
                vid.muted = true;
                vid.onloadedmetadata = () => {
                  resolve({
                    width: vid.videoWidth || 1920,
                    height: vid.videoHeight || 1080,
                    duration: vid.duration || 0,
                  });
                };
                vid.onerror = () =>
                  reject(new Error("Could not decode video metadata."));
                vid.src = previewUrl;
              }
            ),
            inspectVideoMetadata(file),
          ]);

          setMedia((prev) => {
            if (prev?.previewUrl) {
              URL.revokeObjectURL(prev.previewUrl);
            }
            return {
              kind: "video",
              file,
              previewUrl,
              name: file.name,
              size: file.size,
              type: file.type || `video/${container}`,
              width: videoMeta.width,
              height: videoMeta.height,
              durationSeconds: videoMeta.duration,
              inspection,
            };
          });

          setMetadata((prev) => ({
            ...prev,
            filename: sanitizeVideoFilename(file.name, container),
          }));

          pushToast(
            "info",
            "Video loaded & inspected",
            inspection.hasAnyMetadata
              ? inspection.summary
              : "Ready for container scrubbing or AI SEO metadata generation."
          );
        } else {
          const [dimensions, inspection] = await Promise.all([
            new Promise<{ width: number; height: number }>(
              (resolve, reject) => {
                const img = new window.Image();
                img.onload = () =>
                  resolve({
                    width: img.naturalWidth,
                    height: img.naturalHeight,
                  });
                img.onerror = () =>
                  reject(new Error("Could not decode image dimensions."));
                img.src = previewUrl;
              }
            ),
            inspectImageMetadata(file),
          ]);

          setMedia((prev) => {
            if (prev?.previewUrl) {
              URL.revokeObjectURL(prev.previewUrl);
            }
            return {
              kind: "image",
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
            filename: deriveFallbackFilename(file.name, ".jpg"),
          }));

          pushToast(
            "info",
            "Image loaded & inspected",
            inspection.hasAnyMetadata
              ? inspection.summary
              : "Ready for AI SEO metadata generation or manual editing."
          );
        }

        scrollToStudio(false);
      } catch (err) {
        URL.revokeObjectURL(previewUrl);
        pushToast(
          "error",
          "Failed to read media file",
          err instanceof Error ? err.message : "The file may be corrupted."
        );
      } finally {
        setIsInspecting(false);
      }
    },
    [pushToast, scrollToStudio]
  );

  const handleClearMedia = useCallback(() => {
    setMedia((prev) => {
      if (prev?.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
    setMetadata(
      mediaMode === "video" ? DEFAULT_VIDEO_SEO_METADATA : DEFAULT_SEO_METADATA
    );
    setActiveStep(1);
  }, [mediaMode]);

  const handleGenerateWithAi = useCallback(async () => {
    if (!media) {
      pushToast(
        "error",
        "Upload an image or video first",
        "Press Ctrl+U or drop a file before running AI metadata generation."
      );
      setActiveStep(1);
      return;
    }

    setActiveStep(2);
    setIsGenerating(true);
    try {
      const formData = new FormData();

      if (media.kind === "video") {
        const keyframe = await extractVideoThumbnailJpeg(media.previewUrl);
        const container = detectVideoContainer(media.file);
        formData.append("file", keyframe);
        formData.append("mediaType", "video");
        formData.append("targetExt", container);
      } else {
        formData.append("file", media.file);
        formData.append("mediaType", "image");
      }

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
          data.error ||
            "Could not generate metadata. You can still edit all fields manually."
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
        "AI generation error",
        err instanceof Error
          ? err.message
          : "Failed to reach /api/generate-metadata."
      );
    } finally {
      setIsGenerating(false);
    }
  }, [media, keyword, preset, metadata.author, pushToast]);

  const handleDownloadCleanMedia = useCallback(async () => {
    if (!media) {
      pushToast(
        "error",
        "No media selected",
        "Press Ctrl+U or upload an image or video to clean and download."
      );
      setActiveStep(1);
      return;
    }

    setIsDownloading(true);
    try {
      if (media.kind === "video") {
        const { blob, filename, container } = await processVideoFile(
          media.file,
          metadata
        );

        const downloadUrl = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = downloadUrl;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(downloadUrl);

        pushToast(
          "success",
          "Clean SEO video downloaded",
          container === "webm"
            ? `Saved as ${filename} with WebM Tags & Encoder metadata scrubbed.`
            : `Saved as ${filename} with 100% stripped AI/camera atoms & clean SEO MP4 tags.`
        );
        return;
      }

      const formData = new FormData();
      formData.append("file", media.file);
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
        "Clean SEO image downloaded",
        `Saved as ${downloadName} with 100% stripped AI metadata & Windows-native EXIF.`
      );
    } catch (err) {
      pushToast(
        "error",
        "Download failed",
        err instanceof Error ? err.message : "Unexpected error exporting media."
      );
    } finally {
      setIsDownloading(false);
    }
  }, [media, metadata, pushToast]);

  // Global Keyboard Shortcuts: Ctrl/Cmd + U, G, D
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      const key = e.key.toLowerCase();

      if (key === "u") {
        e.preventDefault();
        triggerFilePicker();
      } else if (key === "g") {
        e.preventDefault();
        if (media && !isGenerating) {
          void handleGenerateWithAi();
        } else if (!media) {
          pushToast(
            "info",
            "Upload media first",
            "Press Ctrl+U to pick an image or video, then Ctrl+G to auto-generate SEO metadata."
          );
        }
      } else if (key === "d") {
        e.preventDefault();
        if (media && !isDownloading) {
          setActiveStep(3);
          void handleDownloadCleanMedia();
        } else if (!media) {
          pushToast(
            "info",
            "No media loaded yet",
            "Press Ctrl+U to upload an image or video before downloading."
          );
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    media,
    isGenerating,
    isDownloading,
    triggerFilePicker,
    handleGenerateWithAi,
    handleDownloadCleanMedia,
    pushToast,
  ]);

  const stepTabs: Array<{
    step: StudioStep;
    label: string;
    shortcut: string;
  }> = [
    { step: 1, label: "1. Upload", shortcut: "Ctrl+U" },
    { step: 2, label: "2. AI SEO & Edit", shortcut: "Ctrl+G" },
    { step: 3, label: "3. Export & Tags", shortcut: "Ctrl+D" },
  ];

  const activeVideoContainer =
    media?.kind === "video" ? detectVideoContainer(media.file) : "mp4";

  return (
    <div className="relative min-h-screen flex flex-col">
      <AuroraBackground />

      {/* Shared Hidden File Input supporting both Images & Videos */}
      <input
        ref={fileInputRef}
        type="file"
        accept={[
          ...ALLOWED_MIME_TYPES,
          ...ALLOWED_VIDEO_MIME_TYPES,
          ".mp4",
          ".mov",
          ".webm",
        ].join(",")}
        className="hidden"
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) {
            void handleFileSelected(picked);
          }
          e.target.value = "";
        }}
      />

      {/* 1. Floating Translucent Pill Nav (Pinned Near Top-Center) */}
      <header className="sticky top-4 z-40 mx-auto w-full max-w-3xl px-4">
        <nav
          aria-label="Primary navigation"
          className="flex items-center justify-between gap-4 rounded-full border border-slate-200/90 dark:border-white/12 bg-white/85 dark:bg-[rgba(12,16,23,0.74)] px-3.5 sm:px-5 py-2 backdrop-blur-xl shadow-[0_8px_30px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.12)]"
        >
          {/* Left: Sky-Blue Diamond/Shield Logo Glyph + Wordmark */}
          <a
            href="#"
            className="flex items-center gap-2.5 min-w-0 shrink-0 group"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-sky-200 dark:border-sky-400/35 bg-sky-100/90 dark:bg-sky-400/15 text-sky-600 dark:text-sky-300">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 2L20 7.5V16.5L12 22L4 16.5V7.5L12 2Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 12.2L11.1 14.3L15.4 9.8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight text-[#0f172a] dark:text-white truncate">
              MetaClean Studio
            </span>
          </a>

          {/* Center: Muted Inter Anchor Links with Subtle Pill Hover */}
          <div className="hidden md:flex items-center gap-1.5 text-[14px] font-medium text-[#475569] dark:text-[#9c9c9d]">
            <a
              href="#studio"
              className="rounded-full px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-[#0f172a] dark:hover:text-white transition-colors"
            >
              Studio
            </a>
            <a
              href="#exif-engine"
              className="rounded-full px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-[#0f172a] dark:hover:text-white transition-colors"
            >
              Clean Engine
            </a>
            <a
              href="#features"
              className="rounded-full px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-[#0f172a] dark:hover:text-white transition-colors"
            >
              Features
            </a>
          </div>

          {/* Right: Theme Toggle + Near-White Launch Studio Pill CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => scrollToStudio(true)}
              className="group inline-flex items-center gap-1.5 rounded-full bg-[#0f172a] dark:bg-[#eceef1] px-3.5 py-1.5 text-xs font-medium text-white dark:text-[#111317] hover:bg-sky-700 dark:hover:bg-white transition-colors cursor-pointer"
            >
              <span>Launch Studio</span>
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              >
                <path
                  d="M5 12H19M19 12L13 6M19 12L13 18"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-24">
        {/* 2. Centered Cinematic Hero Header */}
        <section className="mx-auto max-w-4xl text-center">
          {/* Eyebrow Chip */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e2e8f0] dark:border-white/12 bg-white/80 dark:bg-white/[0.05] px-3.5 py-1 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
            <span className="text-[11px] font-mono text-[#475569] dark:text-sky-200/90">
              v2.1 &middot; Image &amp; Video Metadata Stripper + Native SEO Tags
            </span>
          </div>

          {/* Two-Line Scoped Hero H1 (Exactly One Gradient Word: "clean") */}
          <h1 className="hero-headline mt-6 text-[#0f172a] dark:text-white">
            Strip AI traces, ship
            <br />
            <span className="hero-gradient-word">clean</span> SEO media.
          </h1>

          {/* Subtitle */}
          <p className="mx-auto mt-5 max-w-[640px] text-[16px] sm:text-[18px] font-normal leading-relaxed tracking-[0.2px] text-[#475569] dark:text-[#9c9c9d]">
            Scrub hidden EXIF, XMP, IPTC, C2PA, and MP4/WebM container atoms
            from AI-generated images and videos, craft SEO metadata with Gemini
            Vision, and export clean files in seconds.
          </p>

          {/* Two Tactile Keycap-Raised Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={triggerFilePicker}
              className="keycap-btn"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 16V4M12 4L7 9M12 4L17 9"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M4 17V18C4 19.1046 4.89543 20 6 20H18C19.1046 20 20 19.1046 20 18V17"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
              <span>Upload Image or Video</span>
            </button>

            <button
              type="button"
              onClick={() => scrollToStudio(true)}
              className="keycap-btn"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 3L14.2 8.8L20 11L14.2 13.2L12 19L9.8 13.2L4 11L9.8 8.8L12 3Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Open Studio</span>
            </button>
          </div>

          {/* GeistMono Spec Caption */}
          <p className="mt-4 text-[12px] font-mono text-[#64748b] dark:text-[#9c9c9d]">
            PNG &middot; JPG &middot; WEBP (15MB) &amp; MP4 &middot; MOV &middot;
            WEBM (100MB) &mdash; Native EXIF &amp; MP4 Atoms
          </p>
        </section>

        {/* 3. Live Interactive Command-Bar Studio (#studio) */}
        <section
          id="studio"
          ref={studioSectionRef}
          aria-label="MetaClean Studio Command Bar"
          className="mx-auto mt-10 max-w-4xl scroll-mt-24"
        >
          <div className="rounded-[14px] border border-[#e2e8f0] dark:border-white/10 bg-white/85 dark:bg-[rgba(12,16,23,0.78)] backdrop-blur-xl shadow-[0_24px_70px_rgba(2,132,199,0.14),0_2px_10px_rgba(15,23,42,0.06)] dark:shadow-[0_28px_90px_rgba(2,132,199,0.22),0_0_0_1px_rgba(255,255,255,0.04),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden">
            {/* Top Command Header Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#e2e8f0] dark:border-white/10 px-4 py-3 bg-[#f8fafc]/75 dark:bg-white/[0.02]">
              {/* Left: Search/Command Glyph + Native Target Keyword Input */}
              <div className="flex items-center gap-2.5 flex-1 min-w-0 rounded-lg px-2.5 py-1.5 border border-transparent focus-within:border-sky-300 dark:focus-within:border-sky-400/40 focus-within:bg-white/80 dark:focus-within:bg-white/[0.04] focus-within:ring-2 focus-within:ring-sky-500/15 dark:focus-within:ring-sky-400/15 transition-all">
                <Search className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <input
                  ref={keywordInputRef}
                  id="command-keyword-input"
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Type target SEO keyword or niche (optional)..."
                  aria-label="Target SEO keyword or niche"
                  className="w-full bg-transparent text-sm text-[#0f172a] dark:text-white placeholder:text-[#64748b] dark:placeholder:text-[#9c9c9d] focus:outline-none caret-sky-500 dark:caret-sky-400"
                />
              </div>

              {/* Right: Media Mode Toggle + Recessed Segmented Step Tabs */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Images | Videos Mode Switcher */}
                <div
                  role="group"
                  aria-label="Media type"
                  className="inline-flex items-center gap-0.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-1"
                >
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("image")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      mediaMode === "image"
                        ? "bg-white dark:bg-sky-400/15 text-sky-800 dark:text-sky-100 border border-sky-200/90 dark:border-sky-400/35 shadow-sm"
                        : "text-[#475569] dark:text-[#9c9c9d] border border-transparent hover:text-[#0f172a] dark:hover:text-white"
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Images</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("video")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      mediaMode === "video"
                        ? "bg-white dark:bg-sky-400/15 text-sky-800 dark:text-sky-100 border border-sky-200/90 dark:border-sky-400/35 shadow-sm"
                        : "text-[#475569] dark:text-[#9c9c9d] border border-transparent hover:text-[#0f172a] dark:hover:text-white"
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>Videos</span>
                  </button>
                </div>

                {/* Step Tabs */}
                <div
                  role="tablist"
                  aria-label="Studio workflow steps"
                  className="flex items-center gap-1 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.03] p-1 overflow-x-auto shrink-0"
                >
                  {stepTabs.map((tab) => {
                    const isActive = activeStep === tab.step;
                    return (
                      <button
                        key={tab.step}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveStep(tab.step)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                          isActive
                            ? "bg-white dark:bg-sky-400/15 text-sky-800 dark:text-sky-100 border border-sky-200/90 dark:border-sky-400/35 shadow-sm"
                            : "text-[#475569] dark:text-[#9c9c9d] border border-transparent hover:text-[#0f172a] dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/[0.05]"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <kbd
                          className={`hidden sm:inline rounded px-1.5 py-0.5 text-[10px] font-mono transition-colors ${
                            isActive
                              ? "bg-white/90 text-sky-700 border border-sky-200/80 shadow-2xs dark:bg-sky-400/20 dark:text-sky-200 dark:border-sky-400/30"
                              : "bg-slate-200/70 text-slate-600 border border-transparent dark:bg-white/[0.07] dark:text-[#9c9c9d]"
                          }`}
                        >
                          {tab.shortcut}
                        </kbd>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Persistent Compact Active Media Strip on Steps 2 & 3 */}
            {media && activeStep !== 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] dark:border-white/[0.08] bg-sky-50/50 dark:bg-sky-400/[0.05] px-4 py-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  {media.kind === "video" ? (
                    <div className="flex h-9 w-9 items-center justify-center rounded-md border border-sky-200 dark:border-sky-400/30 bg-sky-100 dark:bg-sky-400/15 text-sky-600 dark:text-sky-300 shrink-0">
                      <Film className="h-4 w-4" />
                    </div>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={media.previewUrl}
                      alt={media.name}
                      className="h-9 w-9 rounded-md border border-[#e2e8f0] dark:border-white/15 object-cover shrink-0 bg-black/20"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-medium text-[#0f172a] dark:text-white truncate">
                      {media.name}
                    </p>
                    <p className="text-[11px] font-mono text-[#64748b] dark:text-[#9c9c9d] truncate">
                      {media.width}&times;{media.height}
                      {media.kind === "video"
                        ? ` · ${formatDuration(media.durationSeconds)}`
                        : ""}{" "}
                      &middot; {formatFileSize(media.size)} &middot;{" "}
                      {media.inspection.hasAnyMetadata
                        ? `${media.inspection.detectedTypes.length || 1} metadata group(s) detected`
                        : "Clean headers"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={triggerFilePicker}
                    className="inline-flex items-center gap-1 rounded-md border border-[#e2e8f0] dark:border-white/12 bg-white dark:bg-white/[0.05] px-2 py-1 text-[11px] font-medium text-[#0f172a] dark:text-white hover:border-sky-300 dark:hover:border-sky-400/40 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={handleClearMedia}
                    aria-label="Clear active media"
                    className="inline-flex items-center justify-center rounded-md border border-[#e2e8f0] dark:border-white/12 bg-white dark:bg-white/[0.05] p-1 text-[#475569] dark:text-[#9c9c9d] hover:text-[#0f172a] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Interactive Step-by-Step Studio Body */}
            <div className="p-4 sm:p-5">
              {activeStep === 1 && (
                <UploadInspectionPanel
                  mediaMode={mediaMode}
                  image={media}
                  isInspecting={isInspecting}
                  onTriggerFilePicker={triggerFilePicker}
                  onFileSelected={(file) => void handleFileSelected(file)}
                  onClearImage={handleClearMedia}
                  onProceedToEdit={() => setActiveStep(2)}
                />
              )}

              {activeStep === 2 && (
                <MetadataEditorPanel
                  mediaMode={mediaMode}
                  hasImage={Boolean(media)}
                  preset={preset}
                  onPresetChange={setPreset}
                  metadata={metadata}
                  onMetadataChange={setMetadata}
                  isGenerating={isGenerating}
                  onGenerateWithAi={() => void handleGenerateWithAi()}
                  onBackToUpload={() => setActiveStep(1)}
                  onProceedToExport={() => setActiveStep(3)}
                />
              )}

              {activeStep === 3 && (
                <div className="space-y-4">
                  <WindowsDetailsPreview
                    metadata={metadata}
                    mediaMode={mediaMode}
                    videoContainer={activeVideoContainer}
                  />

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveStep(2)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e2e8f0] dark:border-white/12 bg-white dark:bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-[#475569] dark:text-[#9c9c9d] hover:text-[#0f172a] dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Editor
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDownloadCleanMedia()}
                      disabled={!media || isDownloading}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 dark:bg-sky-400 px-5 py-3 text-sm font-semibold text-white dark:text-[#07080a] hover:bg-sky-700 dark:hover:bg-sky-300 disabled:opacity-45 disabled:cursor-not-allowed shadow-[0_8px_24px_rgba(56,189,248,0.28)] transition-all cursor-pointer"
                    >
                      {isDownloading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {media?.kind === "video"
                            ? "Scrubbing Video Atoms & Exporting..."
                            : "Stripping Metadata & Injecting Windows EXIF..."}
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" />
                          <span>
                            {media?.kind === "video" || mediaMode === "video"
                              ? "Download Clean SEO Video"
                              : "Download Clean SEO Image"}
                          </span>
                          <kbd className="ml-1 rounded bg-white/20 dark:bg-black/20 px-1.5 py-0.5 text-[10px] font-mono">
                            Ctrl+D
                          </kbd>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Command-Bar Footer Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] dark:border-white/10 bg-[#f8fafc]/80 dark:bg-white/[0.02] px-4 py-2.5 text-[11px] font-mono text-[#64748b] dark:text-[#9c9c9d]">
              <span>
                Ctrl+U upload &middot; Ctrl+G auto-SEO &middot; Ctrl+D download
              </span>
              <span>
                MetaClean Studio &middot; Sharp + PiexifJS + ISOBMFF/EBML
              </span>
            </div>
          </div>
        </section>

        {/* 4. Single Centered Ghost Pill Below Command-Bar Studio */}
        <div className="mt-7 flex justify-center">
          <a
            href="#exif-engine"
            className="inline-flex items-center gap-2 rounded-full border border-[#cbd5e1] dark:border-white/15 bg-transparent px-4 py-1.5 text-xs font-medium text-[#475569] dark:text-[#9c9c9d] hover:border-sky-400 dark:hover:border-sky-400/50 hover:text-[#0f172a] dark:hover:text-sky-200 transition-colors"
          >
            <span>Learn how the clean engine works</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Below-the-Fold Section 1: #exif-engine */}
        <section
          id="exif-engine"
          className="mx-auto mt-24 max-w-4xl scroll-mt-24"
        >
          <div className="text-center mb-10">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-600 dark:text-sky-400">
              Clean Engine Pipeline
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-[#0f172a] dark:text-white">
              Three deterministic stages, zero leftover AI traces.
            </h2>
          </div>

          <div className="relative flex flex-col md:flex-row items-stretch gap-4 md:gap-0">
            {/* Stage 01 */}
            <article className="flex-1 rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-white/85 dark:bg-[rgba(12,16,23,0.74)] p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 dark:border-sky-400/30 bg-sky-50 dark:bg-sky-400/12 px-2 py-0.5 font-mono text-[10px] font-medium text-sky-700 dark:text-sky-300">
                  STEP 01
                </span>
                <Layers className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              </div>
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-white">
                100% Strip (Sharp + Container Scrub)
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#9c9c9d]">
                Images re-encode via MozJPEG Q95 while MP4/MOV/WebM videos strip{" "}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  udta
                </code>
                ,{" "}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  meta
                </code>
                ,{" "}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  uuid
                </code>
                ,{" "}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  c2pa
                </code>
                , and EBML{" "}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  Tags
                </code>
                .
              </p>
            </article>

            {/* Connector 01 -> 02 */}
            <div
              aria-hidden="true"
              className="hidden md:flex items-center justify-center px-1.5 shrink-0"
            >
              <div className="w-3 border-t border-dashed border-sky-300 dark:border-sky-400/40" />
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-sky-200 dark:border-sky-400/30 bg-white/90 dark:bg-[#0b1018] text-sky-600 dark:text-sky-400">
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
              <div className="w-3 border-t border-dashed border-sky-300 dark:border-sky-400/40" />
            </div>

            {/* Stage 02 */}
            <article className="flex-1 rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-white/85 dark:bg-[rgba(12,16,23,0.74)] p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 dark:border-sky-400/30 bg-sky-50 dark:bg-sky-400/12 px-2 py-0.5 font-mono text-[10px] font-medium text-sky-700 dark:text-sky-300">
                  STEP 02
                </span>
                <Cpu className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              </div>
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-white">
                Gemini Vision SEO (Images &amp; Keyframes)
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#9c9c9d]">
                Analyzes images or extracted video keyframes to generate a clean
                slug filename, title, subject, description, and 8–12 focused SEO
                tags.
              </p>
            </article>

            {/* Connector 02 -> 03 */}
            <div
              aria-hidden="true"
              className="hidden md:flex items-center justify-center px-1.5 shrink-0"
            >
              <div className="w-3 border-t border-dashed border-sky-300 dark:border-sky-400/40" />
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-sky-200 dark:border-sky-400/30 bg-white/90 dark:bg-[#0b1018] text-sky-600 dark:text-sky-400">
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
              <div className="w-3 border-t border-dashed border-sky-300 dark:border-sky-400/40" />
            </div>

            {/* Stage 03 */}
            <article className="flex-1 rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-white/85 dark:bg-[rgba(12,16,23,0.74)] p-5 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 dark:border-sky-400/30 bg-sky-50 dark:bg-sky-400/12 px-2 py-0.5 font-mono text-[10px] font-medium text-sky-700 dark:text-sky-300">
                  STEP 03
                </span>
                <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              </div>
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-white">
                Native Windows EXIF &amp; MP4 Atoms
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#9c9c9d]">
                Writes UTF-16LE{" "}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  XPTitle
                </code>
                /
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  XPKeywords
                </code>{" "}
                for JPEGs or clean{" "}
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  ©nam
                </code>
                /
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  ©cmt
                </code>
                /
                <code className="font-mono text-sky-700 dark:text-sky-300">
                  ©ART
                </code>{" "}
                atoms for MP4/MOV with zero re-encoding quality loss.
              </p>
            </article>
          </div>
        </section>

        {/* Below-the-Fold Section 2: #features */}
        <section
          id="features"
          className="mx-auto mt-20 pt-16 max-w-4xl scroll-mt-24 border-t border-slate-200/70 dark:border-white/[0.07]"
        >
          <div className="text-center mb-10">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-600 dark:text-sky-400">
              Built for Creators
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-[#0f172a] dark:text-white">
              Fast, private, and Windows-native.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-white/75 dark:bg-[rgba(12,16,23,0.68)] p-5 backdrop-blur-xl">
              <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-sky-400 mb-3" />
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-white">
                Zero AI Trace Retention
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#9c9c9d]">
                Stateless in-memory processing — uploaded images and videos are
                never persisted to disk or cloud buckets.
              </p>
            </div>

            <div className="rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-white/75 dark:bg-[rgba(12,16,23,0.68)] p-5 backdrop-blur-xl">
              <Layers className="h-4 w-4 text-sky-600 dark:text-sky-400 mb-3" />
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-white">
                Windows Explorer Native Parity
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#9c9c9d]">
                Every field maps 1:1 to Windows{" "}
                <span className="font-mono text-sky-700 dark:text-sky-300">
                  Properties &rarr; Details
                </span>{" "}
                for both JPEGs and MP4/MOV videos without native binaries.
              </p>
            </div>

            <div className="rounded-xl border border-[#e2e8f0] dark:border-white/10 bg-white/75 dark:bg-[rgba(12,16,23,0.68)] p-5 backdrop-blur-xl">
              <Keyboard className="h-4 w-4 text-sky-600 dark:text-sky-400 mb-3" />
              <h3 className="text-sm font-semibold text-[#0f172a] dark:text-white">
                Instant Keyboard Workflow
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#9c9c9d]">
                Run the full strip-to-export loop from your keyboard with{" "}
                <span className="font-mono text-sky-700 dark:text-sky-300">
                  Ctrl+U
                </span>
                ,{" "}
                <span className="font-mono text-sky-700 dark:text-sky-300">
                  Ctrl+G
                </span>
                , and{" "}
                <span className="font-mono text-sky-700 dark:text-sky-300">
                  Ctrl+D
                </span>
                .
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Centered Static Footer Bar (Zero Overlap) */}
      <footer className="relative z-10 border-t border-slate-200/80 dark:border-white/[0.08] py-7 px-4 text-center">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.03] px-3.5 py-1 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
            <span className="text-[11px] font-mono text-[#475569] dark:text-sky-200/90">
              100% AI Trace Strip &middot; Sharp + ISOBMFF/EBML + Gemini
              Vision
            </span>
          </div>
          <p className="text-[11px] font-mono text-[#64748b] dark:text-[#9c9c9d]">
            MetaClean Studio &mdash; Zero-retention AI image &amp; video
            metadata cleaner.
          </p>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
