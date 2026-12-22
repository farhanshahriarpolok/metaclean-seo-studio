export type MediaMode = "image" | "video";

export type PlatformPreset =
  | "general-seo"
  | "facebook-instagram"
  | "youtube-thumbnail";

export interface PlatformPresetOption {
  id: PlatformPreset;
  label: string;
  shortLabel: string;
  description: string;
}

export const PLATFORM_PRESETS: PlatformPresetOption[] = [
  {
    id: "general-seo",
    label: "General SEO",
    shortLabel: "General SEO",
    description: "Google search, blog embeds & search-rich descriptive metadata",
  },
  {
    id: "facebook-instagram",
    label: "Facebook / Instagram",
    shortLabel: "FB / IG",
    description: "Scroll-stopping social titles, relatable copy & discovery tags",
  },
  {
    id: "youtube-thumbnail",
    label: "YouTube",
    shortLabel: "YouTube",
    description: "High-CTR titles, curiosity hooks & searchable video keywords",
  },
];

export interface SeoMetadata {
  filename: string;
  title: string;
  subject: string;
  description: string;
  tags: string[];
  author: string;
  rating: number;
}

export const DEFAULT_SEO_METADATA: SeoMetadata = {
  filename: "clean-seo-image.jpg",
  title: "",
  subject: "",
  description: "",
  tags: [],
  author: "MetaClean Studio",
  rating: 5,
};

export const DEFAULT_VIDEO_SEO_METADATA: SeoMetadata = {
  filename: "clean-seo-video.mp4",
  title: "",
  subject: "",
  description: "",
  tags: [],
  author: "MetaClean Studio",
  rating: 5,
};

export interface MetadataInspection {
  detectedTypes: string[];
  aiSignals: string[];
  hasAnyMetadata: boolean;
  summary: string;
}

export type BatchItemStatus =
  | "idle"
  | "generating-ai"
  | "ai-ready"
  | "cleaning"
  | "done"
  | "error";

export interface BatchItem {
  id: string;
  file: File;
  mediaType: MediaMode;
  previewUrl: string;
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  durationSeconds?: number;
  inspection: MetadataInspection;
  metadata: SeoMetadata;
  status: BatchItemStatus;
  errorMessage?: string;
}

export interface UploadedMediaInfo {
  kind: MediaMode;
  file: File;
  previewUrl: string;
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  durationSeconds?: number;
  inspection: MetadataInspection;
}

export type UploadedImageInfo = UploadedMediaInfo;

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB for images
export const MAX_VIDEO_FILE_SIZE_BYTES = 200 * 1024 * 1024; // 200MB for videos
export const MAX_BATCH_IMAGES = 20;
export const MAX_BATCH_VIDEOS = 5;

export const ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
] as const;
