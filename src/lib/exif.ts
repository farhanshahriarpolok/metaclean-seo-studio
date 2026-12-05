import piexif from "piexifjs";
import type { SeoMetadata } from "./types";

const RATING_PERCENT_MAP: Record<number, number> = {
  1: 1,
  2: 25,
  3: 50,
  4: 75,
  5: 99,
};

/**
 * Sanitizes a user or AI-generated filename into a lowercase, hyphen-separated,
 * ASCII-safe SEO filename ending with `.jpg`.
 */
export function sanitizeSeoFilename(raw: string): string {
  const withoutExt = raw.trim().replace(/\.(jpe?g|png|webp|gif|bmp|avif)$/i, "");
  const slug = withoutExt
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);

  return `${slug || "clean-seo-image"}.jpg`;
}

/**
 * Sanitizes text for standard EXIF ASCII fields (ImageDescription, Artist)
 * so piexifjs writes valid ASCII without corrupting byte offsets.
 */
function toExifAscii(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Encodes a string into a UTF-16LE byte array with a 2-byte null terminator ([0, 0]),
 * matching the Windows File Explorer XP* EXIF tag specification.
 */
export function encodeUtf16LeNullTerminated(value: string): number[] {
  const buf = Buffer.from(`${value}\0`, "utf16le");
  return Array.from(buf);
}

/**
 * Clamps star rating to 1..5 and maps it to Windows RatingPercent (1, 25, 50, 75, 99).
 */
export function clampRating(rating: number): number {
  if (!Number.isFinite(rating)) return 5;
  return Math.min(5, Math.max(1, Math.round(rating)));
}

export function ratingToPercent(rating: number): number {
  const clamped = clampRating(rating);
  return RATING_PERCENT_MAP[clamped] ?? 99;
}

/**
 * Injects Windows Explorer-compatible EXIF metadata into a clean JPEG buffer.
 * Assumes all pre-existing metadata has already been stripped by `sharp`.
 */
export function injectWindowsExif(
  cleanJpegBuffer: Buffer,
  metadata: SeoMetadata
): Buffer {
  const title = metadata.title.trim();
  const subject = metadata.subject.trim();
  const description = metadata.description.trim();
  const author = metadata.author.trim();
  const cleanTags = metadata.tags
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  const keywordsSemicolon = cleanTags.join(";");
  const rating = clampRating(metadata.rating);
  const ratingPercent = ratingToPercent(rating);

  const zeroth: Record<number, string | number | number[]> = {};

  // Standard EXIF ASCII fields
  const asciiDesc = toExifAscii(description || title);
  if (asciiDesc) {
    zeroth[piexif.ImageIFD.ImageDescription] = asciiDesc; // 0x010E
  }
  const asciiAuthor = toExifAscii(author);
  if (asciiAuthor) {
    zeroth[piexif.ImageIFD.Artist] = asciiAuthor; // 0x013B
  }

  // Windows Explorer native XP* UTF-16LE fields
  if (title) {
    zeroth[piexif.ImageIFD.XPTitle] = encodeUtf16LeNullTerminated(title); // 0x9C9B
  }
  if (description) {
    zeroth[piexif.ImageIFD.XPComment] = encodeUtf16LeNullTerminated(description); // 0x9C9C
  }
  if (author) {
    zeroth[piexif.ImageIFD.XPAuthor] = encodeUtf16LeNullTerminated(author); // 0x9C9D
  }
  if (keywordsSemicolon) {
    zeroth[piexif.ImageIFD.XPKeywords] =
      encodeUtf16LeNullTerminated(keywordsSemicolon); // 0x9C9E
  }
  if (subject) {
    zeroth[piexif.ImageIFD.XPSubject] = encodeUtf16LeNullTerminated(subject); // 0x9C9F
  }

  // Windows Star Rating fields
  zeroth[piexif.ImageIFD.Rating] = rating; // 0x4746
  zeroth[piexif.ImageIFD.RatingPercent] = ratingPercent; // 0x4749

  const exifBytes = piexif.dump({
    "0th": zeroth,
    Exif: {},
    GPS: {},
    Interop: {},
    "1st": {},
    thumbnail: null,
  });

  const binaryJpeg = cleanJpegBuffer.toString("binary");
  const withExifBinary = piexif.insert(exifBytes, binaryJpeg);
  return Buffer.from(withExifBinary, "binary");
}
