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
    description: "Google Images, blog articles & search-rich descriptive metadata",
  },
  {
    id: "facebook-instagram",
    label: "Facebook / Instagram",
    shortLabel: "FB / IG",
    description: "Scroll-stopping social titles, relatable copy & discovery tags",
  },
  {
    id: "youtube-thumbnail",
    label: "YouTube Thumbnail",
    shortLabel: "YouTube",
    description: "High-CTR thumbnail titles, curiosity hooks & search keywords",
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

export interface MetadataInspection {
  detectedTypes: string[];
  aiSignals: string[];
  hasAnyMetadata: boolean;
  summary: string;
}

export interface UploadedImageInfo {
  file: File;
  previewUrl: string;
  name: string;
  size: number;
  type: string;
  width: number;
  height: number;
  inspection: MetadataInspection;
}

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15MB
export const ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;
