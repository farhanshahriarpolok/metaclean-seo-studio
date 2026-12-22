import JSZip from "jszip";
import type { BatchItem } from "./types";
import { detectVideoContainer, sanitizeVideoFilename } from "./videoClean";

function sanitizeImageFilenameClient(raw: string): string {
  const withoutExt = raw
    .trim()
    .replace(/\.(jpe?g|png|webp|gif|bmp|avif)$/i, "");
  const slug = withoutExt
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);

  return `${slug || "clean-seo-image"}.jpg`;
}

export function getNormalizedOutputFilename(item: BatchItem): string {
  if (item.mediaType === "video") {
    const container = detectVideoContainer(item.file);
    return sanitizeVideoFilename(item.metadata.filename || item.name, container);
  }
  return sanitizeImageFilenameClient(item.metadata.filename || item.name);
}

/**
 * Deduplicates colliding output filenames across a batch so no file
 * overwrites another inside the exported ZIP archive.
 */
export function deduplicateBatchFilenames(
  items: BatchItem[]
): Map<string, string> {
  const usedCounts = new Map<string, number>();
  const result = new Map<string, string>();

  for (const item of items) {
    const baseName = getNormalizedOutputFilename(item);
    const lowerKey = baseName.toLowerCase();
    const seen = usedCounts.get(lowerKey) ?? 0;

    if (seen === 0) {
      usedCounts.set(lowerKey, 1);
      result.set(item.id, baseName);
    } else {
      const nextCount = seen + 1;
      usedCounts.set(lowerKey, nextCount);
      const dotIdx = baseName.lastIndexOf(".");
      const stem = dotIdx > 0 ? baseName.slice(0, dotIdx) : baseName;
      const ext = dotIdx > 0 ? baseName.slice(dotIdx) : "";
      let candidate = `${stem}-${nextCount}${ext}`;
      while (usedCounts.has(candidate.toLowerCase())) {
        const bumped = (usedCounts.get(lowerKey) ?? nextCount) + 1;
        usedCounts.set(lowerKey, bumped);
        candidate = `${stem}-${bumped}${ext}`;
      }
      usedCounts.set(candidate.toLowerCase(), 1);
      result.set(item.id, candidate);
    }
  }

  return result;
}

export function formatBatchZipFilename(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `metaclean-batch-${yyyy}${mm}${dd}-${hh}${min}.zip`;
}

export async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>
): Promise<void> {
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, concurrency), items.length);

  const runners = Array.from({ length: workerCount }, async () => {
    while (true) {
      const current = nextIndex++;
      if (current >= items.length) break;
      await worker(items[current], current);
    }
  });

  await Promise.all(runners);
}

/**
 * Bundles cleaned media blobs client-side using STORE compression
 * (instantaneous & memory-light for already-compressed JPEG/MP4/WebM).
 */
export async function createBatchZipBlob(
  entries: Array<{ filename: string; data: Blob }>
): Promise<Blob> {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.filename, entry.data, { compression: "STORE" });
  }
  return zip.generateAsync({
    type: "blob",
    compression: "STORE",
  });
}
