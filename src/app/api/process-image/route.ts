import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { injectWindowsExif, sanitizeSeoFilename, clampRating } from "@/lib/exif";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  type SeoMetadata,
} from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawMetadata = formData.get("metadata");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_MIME_TYPES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload PNG, JPG/JPEG, or WEBP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 15MB size limit." },
        { status: 400 }
      );
    }

    let parsedMeta: Partial<SeoMetadata> = {};
    if (typeof rawMetadata === "string" && rawMetadata.trim()) {
      try {
        parsedMeta = JSON.parse(rawMetadata) as Partial<SeoMetadata>;
      } catch {
        return NextResponse.json(
          { error: "Invalid metadata JSON payload." },
          { status: 400 }
        );
      }
    }

    const safeFilename = sanitizeSeoFilename(
      parsedMeta.filename || file.name || "clean-seo-image.jpg"
    );

    const normalizedMeta: SeoMetadata = {
      filename: safeFilename,
      title: String(parsedMeta.title ?? "").trim(),
      subject: String(parsedMeta.subject ?? "").trim(),
      description: String(parsedMeta.description ?? "").trim(),
      tags: Array.isArray(parsedMeta.tags)
        ? parsedMeta.tags
            .map((t) => String(t).trim())
            .filter((t) => t.length > 0)
        : [],
      author: String(parsedMeta.author ?? "").trim(),
      rating: clampRating(Number(parsedMeta.rating ?? 5)),
    };

    const inputBuffer = Buffer.from(await file.arrayBuffer());

    // 1. Strip 100% of existing EXIF/XMP/IPTC/C2PA/PNG metadata and re-encode cleanly to high-quality JPEG
    // `.rotate()` applies any EXIF orientation to pixels before metadata is discarded.
    const cleanJpegBuffer = await sharp(inputBuffer)
      .rotate()
      .jpeg({ quality: 95, mozjpeg: true })
      .toBuffer();

    // 2. Inject Windows Explorer-compatible EXIF tags (UTF-16LE XP* + ASCII + Rating)
    const finalJpegBuffer = injectWindowsExif(cleanJpegBuffer, normalizedMeta);

    return new NextResponse(new Uint8Array(finalJpegBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "Content-Length": String(finalJpegBuffer.length),
        "X-MetaClean-Stripped": "true",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[process-image] Error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to process image.";
    return NextResponse.json(
      { error: `Image processing failed: ${message}` },
      { status: 500 }
    );
  }
}
