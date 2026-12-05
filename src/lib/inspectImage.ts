import type { MetadataInspection } from "./types";

const AI_SIGNATURE_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: "C2PA / Content Credentials", pattern: /c2pa|contentauth|jumbf/i },
  { label: "Gemini / Google AI", pattern: /made with google ai|gemini|synthid|imagen/i },
  { label: "OpenAI / ChatGPT / DALL-E", pattern: /openai|chatgpt|dall-e|gpt-image/i },
  { label: "Midjourney", pattern: /midjourney|mj\s+v\d/i },
  { label: "Stable Diffusion / ComfyUI", pattern: /stable diffusion|comfyui|automatic1111|cfg scale:|negative prompt:/i },
  { label: "Adobe Firefly", pattern: /firefly|trainedalgorithmicmedia/i },
];

/**
 * Inspects raw image bytes in the browser to detect embedded EXIF, XMP, IPTC,
 * C2PA, PNG text chunks, WEBP metadata chunks, and common AI generator markers.
 */
export async function inspectImageMetadata(
  file: File
): Promise<MetadataInspection> {
  // Inspect up to the first 512KB + last 64KB to catch headers and trailing metadata chunks quickly
  const headSlice = file.slice(0, Math.min(file.size, 512 * 1024));
  const headBuffer = new Uint8Array(await headSlice.arrayBuffer());

  let tailBuffer = new Uint8Array(0);
  if (file.size > 512 * 1024) {
    const tailStart = Math.max(512 * 1024, file.size - 64 * 1024);
    tailBuffer = new Uint8Array(await file.slice(tailStart).arrayBuffer());
  }

  const decoder = new TextDecoder("latin1");
  const rawText = decoder.decode(headBuffer) + decoder.decode(tailBuffer);

  const detectedTypes = new Set<string>();
  const aiSignals = new Set<string>();

  // Check JPEG markers / EXIF / IPTC / XMP / JUMBF
  if (rawText.includes("Exif\0\0") || rawText.includes("Exif\0")) {
    detectedTypes.add("EXIF");
  }
  if (
    rawText.includes("http://ns.adobe.com/xap/") ||
    rawText.includes("<x:xmpmeta") ||
    rawText.includes("XMP ")
  ) {
    detectedTypes.add("XMP");
  }
  if (rawText.includes("Photoshop 3.0") || rawText.includes("8BIM")) {
    detectedTypes.add("IPTC");
  }
  if (
    rawText.includes("c2pa") ||
    rawText.includes("jumb") ||
    rawText.includes("ContentCredentials")
  ) {
    detectedTypes.add("C2PA");
  }

  // Check PNG metadata chunks (tEXt, iTXt, zTXt, eXIf)
  if (
    headBuffer.length > 8 &&
    headBuffer[0] === 0x89 &&
    headBuffer[1] === 0x50 &&
    headBuffer[2] === 0x4e &&
    headBuffer[3] === 0x47
  ) {
    if (
      rawText.includes("tEXt") ||
      rawText.includes("iTXt") ||
      rawText.includes("zTXt")
    ) {
      detectedTypes.add("PNG Text");
    }
    if (rawText.includes("eXIf")) {
      detectedTypes.add("EXIF");
    }
  }

  // Check WEBP chunks (EXIF / XMP )
  if (rawText.startsWith("RIFF") && rawText.slice(8, 12) === "WEBP") {
    if (rawText.includes("EXIF")) {
      detectedTypes.add("EXIF");
    }
    if (rawText.includes("XMP ")) {
      detectedTypes.add("XMP");
    }
  }

  // Check AI generator signatures
  for (const sig of AI_SIGNATURE_PATTERNS) {
    if (sig.pattern.test(rawText)) {
      aiSignals.add(sig.label);
    }
  }

  const typesList = Array.from(detectedTypes);
  const aiList = Array.from(aiSignals);
  const hasAnyMetadata = typesList.length > 0 || aiList.length > 0;

  let summary = "No standard headers detected — will still deep-clean & re-encode";
  if (aiList.length > 0) {
    summary = `AI / Provenance metadata detected (${[...typesList, ...aiList].slice(0, 3).join(", ")})`;
  } else if (typesList.length > 0) {
    summary = `Embedded metadata found (${typesList.join(", ")}) — ready to strip`;
  }

  return {
    detectedTypes: typesList,
    aiSignals: aiList,
    hasAnyMetadata,
    summary,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
