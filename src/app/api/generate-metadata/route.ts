import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { sanitizeSeoFilename, clampRating } from "@/lib/exif";
import { sanitizeVideoFilename, type VideoContainer } from "@/lib/videoClean";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  type MediaMode,
  type PlatformPreset,
  type SeoMetadata,
} from "@/lib/types";

const PRESET_GUIDANCE: Record<PlatformPreset, string> = {
  "general-seo":
    "Optimize for Google Images, organic web search, and editorial blog SEO. Use clear, descriptive, keyword-rich language that accurately describes the visual scene.",
  "facebook-instagram":
    "Optimize for Facebook and Instagram discovery. Craft an engaging, visually vivid title and conversational description with high-reach lifestyle/niche discovery tags.",
  "youtube-thumbnail":
    "Optimize for YouTube video thumbnails and search. Craft a punchy, high-CTR title, clear topic subject, compelling summary comment, and searchable YouTube keywords.",
};

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "your_key_here") {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured. Add a valid key in .env.local (or Vercel Environment Variables) to enable AI auto-generation, or fill the fields manually.",
          code: "MISSING_API_KEY",
        },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const keyword = String(formData.get("keyword") ?? "").trim();
    const rawPreset = String(formData.get("preset") ?? "general-seo").trim();
    const currentAuthor = String(formData.get("author") ?? "").trim();
    const rawMediaType = String(formData.get("mediaType") ?? "image").trim();
    const rawTargetExt = String(formData.get("targetExt") ?? "mp4").trim().toLowerCase();

    const mediaType: MediaMode = rawMediaType === "video" ? "video" : "image";
    const videoExt: VideoContainer =
      rawTargetExt === "mov" || rawTargetExt === "webm" ? rawTargetExt : "mp4";
    const outputExt = mediaType === "video" ? `.${videoExt}` : ".jpg";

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

    const preset: PlatformPreset =
      rawPreset === "facebook-instagram" || rawPreset === "youtube-thumbnail"
        ? rawPreset
        : "general-seo";

    const arrayBuffer = await file.arrayBuffer();
    const base64Image = Buffer.from(arrayBuffer).toString("base64");

    const ai = new GoogleGenAI({ apiKey });

    const prompt = [
      "You are an expert visual SEO strategist and digital asset metadata specialist.",
      mediaType === "video"
        ? "Analyze the attached video keyframe carefully and generate 100% original, human-sounding, SEO-optimized metadata suitable for MP4/video container tags and web publishing."
        : "Analyze the attached image carefully and generate 100% original, human-sounding, SEO-optimized metadata suitable for Windows Explorer file properties and web publishing.",
      `Platform focus: ${PRESET_GUIDANCE[preset]}`,
      keyword
        ? `Target Keyword / Niche to weave naturally into the filename, title, subject, description, and tags: "${keyword}".`
        : mediaType === "video"
        ? "No specific target keyword was supplied — infer the strongest natural search keywords from the video frame content."
        : "No specific target keyword was supplied — infer the strongest natural search keywords from the image content.",
      "Rules:",
      `- filename: lowercase, hyphen-separated, concise SEO slug (4-8 words) ending in \`${outputExt}\`. No special characters.`,
      "- title: crisp, compelling SEO title (45-70 characters).",
      "- subject: concise topical category/subject line (30-60 characters).",
      "- description: rich, natural 1-2 sentence meta description / Windows comment (110-180 characters).",
      "- tags: exactly 8 to 12 highly relevant, distinct SEO keywords/phrases (no hashtags `#`).",
      "- Do NOT mention 'AI-generated', 'Midjourney', 'ChatGPT', 'Gemini', 'Sora', 'Runway', or 'prompt' anywhere in the metadata.",
    ].join("\n");

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: file.type,
                data: base64Image,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            filename: {
              type: Type.STRING,
              description: "Lowercase hyphen-separated SEO filename ending in .jpg",
            },
            title: {
              type: Type.STRING,
              description: "Windows Explorer Title / SEO title",
            },
            subject: {
              type: Type.STRING,
              description: "Windows Explorer Subject line",
            },
            description: {
              type: Type.STRING,
              description: "Windows Explorer Comments / SEO meta description",
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "8 to 12 relevant SEO keywords without hashtags",
            },
          },
          required: ["filename", "title", "subject", "description", "tags"],
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    let parsed: Partial<SeoMetadata>;
    try {
      parsed = JSON.parse(rawText) as Partial<SeoMetadata>;
    } catch {
      return NextResponse.json(
        { error: "Failed to parse structured metadata from Gemini response." },
        { status: 502 }
      );
    }

    const cleanedTags = Array.isArray(parsed.tags)
      ? Array.from(
          new Set(
            parsed.tags
              .map((tag) => String(tag).replace(/^#+/, "").trim())
              .filter((tag) => tag.length > 0)
          )
        ).slice(0, 12)
      : [];

    const result: SeoMetadata = {
      filename:
        mediaType === "video"
          ? sanitizeVideoFilename(
              parsed.filename || `clean-seo-video.${videoExt}`,
              videoExt
            )
          : sanitizeSeoFilename(parsed.filename || "clean-seo-image.jpg"),
      title: String(parsed.title ?? "").trim(),
      subject: String(parsed.subject ?? "").trim(),
      description: String(parsed.description ?? "").trim(),
      tags: cleanedTags,
      author: currentAuthor || "MetaClean Studio",
      rating: clampRating(5),
    };

    return NextResponse.json({ metadata: result });
  } catch (error) {
    console.error("[generate-metadata] Error:", error);
    const message =
      error instanceof Error ? error.message : "Unexpected error generating metadata.";
    const isAuthError = /api key|unauthorized|401|403|permission/i.test(message);

    return NextResponse.json(
      {
        error: isAuthError
          ? "Gemini API authentication failed. Please verify your GEMINI_API_KEY in .env.local."
          : `AI metadata generation failed: ${message}`,
      },
      { status: isAuthError ? 401 : 500 }
    );
  }
}
