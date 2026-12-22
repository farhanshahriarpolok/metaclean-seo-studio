import type { MetadataInspection, SeoMetadata } from "./types";

const AI_VIDEO_SIGNATURE_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: "C2PA / Content Credentials", pattern: /c2pa|contentauth|jumbf/i },
  { label: "Sora / OpenAI", pattern: /openai|sora/i },
  { label: "Google Veo / Gemini", pattern: /made with google ai|veo|gemini|synthid/i },
  { label: "Runway", pattern: /runway|gen-2|gen-3/i },
  { label: "Kling AI", pattern: /kling/i },
  { label: "Pika", pattern: /pika\.art|pika labs/i },
  { label: "Luma Dream Machine", pattern: /luma|dream machine/i },
  { label: "ComfyUI / Stable Video", pattern: /comfyui|stable video|animatediff/i },
];

export type VideoContainer = "mp4" | "mov" | "webm";

export function detectVideoContainer(file: File): VideoContainer {
  const name = file.name.toLowerCase();
  if (file.type === "video/webm" || name.endsWith(".webm")) return "webm";
  if (file.type === "video/quicktime" || name.endsWith(".mov")) return "mov";
  return "mp4";
}

export function sanitizeVideoFilename(
  raw: string,
  container: VideoContainer = "mp4"
): string {
  const withoutExt = raw
    .trim()
    .replace(/\.(mp4|mov|m4v|webm|mkv|avi|jpe?g|png|webp)$/i, "");
  const slug = withoutExt
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);

  return `${slug || "clean-seo-video"}.${container}`;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Inspects head + tail bytes of a video file to detect container metadata
 * atoms (MP4 udta/meta/uuid, XMP, C2PA, WebM Tags, encoder strings, AI markers).
 */
export async function inspectVideoMetadata(
  file: File
): Promise<MetadataInspection> {
  const chunk = 512 * 1024;
  const headSlice = file.slice(0, Math.min(file.size, chunk));
  const headBuffer = new Uint8Array(await headSlice.arrayBuffer());

  let tailBuffer = new Uint8Array(0);
  if (file.size > chunk) {
    const tailStart = Math.max(chunk, file.size - chunk);
    tailBuffer = new Uint8Array(await file.slice(tailStart).arrayBuffer());
  }

  const decoder = new TextDecoder("latin1");
  const rawText = decoder.decode(headBuffer) + decoder.decode(tailBuffer);

  const detectedTypes = new Set<string>();
  const aiSignals = new Set<string>();

  const container = detectVideoContainer(file);

  if (container === "webm") {
    if (rawText.includes("Lavf") || rawText.includes("libwebm") || rawText.includes("mkvmerge")) {
      detectedTypes.add("Encoder App");
    }
    // EBML Tags ID 0x12 0x54 0xC3 0x67
    if (containsBytes(headBuffer, [0x12, 0x54, 0xc3, 0x67]) || containsBytes(tailBuffer, [0x12, 0x54, 0xc3, 0x67])) {
      detectedTypes.add("WebM Tags");
    }
  } else {
    if (rawText.includes("udta")) detectedTypes.add("MP4 udta");
    if (rawText.includes("ilst") || rawText.includes("meta")) detectedTypes.add("MP4 meta");
    if (rawText.includes("com.apple.quicktime")) detectedTypes.add("QuickTime");
    if (rawText.includes("Lavf") || rawText.includes("HandBrake") || rawText.includes("FFmpeg")) {
      detectedTypes.add("Encoder Info");
    }
  }

  if (
    rawText.includes("http://ns.adobe.com/xap/") ||
    rawText.includes("<x:xmpmeta") ||
    rawText.includes("XMP_")
  ) {
    detectedTypes.add("XMP");
  }
  if (
    rawText.includes("c2pa") ||
    rawText.includes("jumb") ||
    rawText.includes("ContentCredentials")
  ) {
    detectedTypes.add("C2PA");
  }

  for (const sig of AI_VIDEO_SIGNATURE_PATTERNS) {
    if (sig.pattern.test(rawText)) {
      aiSignals.add(sig.label);
    }
  }

  const typesList = Array.from(detectedTypes);
  const aiList = Array.from(aiSignals);
  const hasAnyMetadata = typesList.length > 0 || aiList.length > 0;

  let summary = "No standard metadata atoms detected — will still deep-scrub container";
  if (aiList.length > 0) {
    summary = `AI / Provenance metadata detected (${[...typesList, ...aiList].slice(0, 3).join(", ")})`;
  } else if (typesList.length > 0) {
    summary = `Embedded container metadata found (${typesList.join(", ")}) — ready to strip`;
  }

  return {
    detectedTypes: typesList,
    aiSignals: aiList,
    hasAnyMetadata,
    summary,
  };
}

function containsBytes(haystack: Uint8Array, needle: number[]): boolean {
  if (haystack.length < needle.length) return false;
  outer: for (let i = 0; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// ISOBMFF (MP4 / MOV) Binary Scrubber & SEO Atom Injector
// ---------------------------------------------------------------------------

interface IsoBox {
  type: string;
  origOffset: number;
  origSize: number;
  headerSize: number;
  data: Uint8Array;
  children?: IsoBox[];
}

const CONTAINER_BOXES = new Set([
  "moov",
  "trak",
  "mdia",
  "minf",
  "stbl",
  "edts",
  "dinf",
]);

const STRIP_BOXES = new Set([
  "udta",
  "meta",
  "uuid",
  "c2pa",
  "jumb",
  "XMP_",
  "free",
  "skip",
  "wide",
]);

function readFourCC(bytes: Uint8Array, offset: number): string {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3]
  );
}

function writeUint32BE(buf: Uint8Array, offset: number, val: number): void {
  const v = val >>> 0;
  buf[offset] = (v >>> 24) & 0xff;
  buf[offset + 1] = (v >>> 16) & 0xff;
  buf[offset + 2] = (v >>> 8) & 0xff;
  buf[offset + 3] = v & 0xff;
}

function readUint32BE(buf: Uint8Array, offset: number): number {
  return (
    ((buf[offset] << 24) |
      (buf[offset + 1] << 16) |
      (buf[offset + 2] << 8) |
      buf[offset + 3]) >>>
    0
  );
}

function readUint64BE(buf: Uint8Array, offset: number): number {
  const hi = readUint32BE(buf, offset);
  const lo = readUint32BE(buf, offset + 4);
  return hi * 0x100000000 + lo;
}

function writeUint64BE(buf: Uint8Array, offset: number, val: number): void {
  const hi = Math.floor(val / 0x100000000) >>> 0;
  const lo = val >>> 0;
  writeUint32BE(buf, offset, hi);
  writeUint32BE(buf, offset + 4, lo);
}

function parseIsoBoxes(
  bytes: Uint8Array,
  start: number,
  end: number,
  baseFileOffset: number
): IsoBox[] {
  const boxes: IsoBox[] = [];
  let cursor = start;

  while (cursor + 8 <= end) {
    const size32 = readUint32BE(bytes, cursor);
    const type = readFourCC(bytes, cursor + 4);

    let headerSize = 8;
    let totalSize = size32;

    if (size32 === 1) {
      if (cursor + 16 > end) break;
      totalSize = readUint64BE(bytes, cursor + 8);
      headerSize = 16;
    } else if (size32 === 0) {
      totalSize = end - cursor;
    }

    if (totalSize < headerSize || cursor + totalSize > end) {
      break;
    }

    const payloadStart = cursor + headerSize;
    const payloadEnd = cursor + totalSize;
    // Use zero-copy subarray for large boxes like mdat; only copy small offset tables we mutate
    const payload =
      type === "stco" || type === "co64"
        ? bytes.slice(payloadStart, payloadEnd)
        : bytes.subarray(payloadStart, payloadEnd);

    const box: IsoBox = {
      type,
      origOffset: baseFileOffset + cursor,
      origSize: totalSize,
      headerSize,
      data: payload,
    };

    if (CONTAINER_BOXES.has(type)) {
      box.children = parseIsoBoxes(
        bytes,
        payloadStart,
        payloadEnd,
        baseFileOffset
      );
    }

    boxes.push(box);
    cursor += totalSize;
  }

  return boxes;
}

function makeBox(type: string, payload: Uint8Array): Uint8Array {
  const total = 8 + payload.length;
  const out = new Uint8Array(total);
  writeUint32BE(out, 0, total);
  for (let i = 0; i < 4; i++) {
    out[4 + i] = type.charCodeAt(i) & 0xff;
  }
  out.set(payload, 8);
  return out;
}

function makeBoxBytes(typeBytes: number[], payload: Uint8Array): Uint8Array {
  const total = 8 + payload.length;
  const out = new Uint8Array(total);
  writeUint32BE(out, 0, total);
  out[4] = typeBytes[0];
  out[5] = typeBytes[1];
  out[6] = typeBytes[2];
  out[7] = typeBytes[3];
  out.set(payload, 8);
  return out;
}

function concatUint8Arrays(arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((sum, arr) => sum + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
}

function makeItunesDataAtom(text: string): Uint8Array {
  const encoded = new TextEncoder().encode(text);
  const payload = new Uint8Array(8 + encoded.length);
  // version (1) + flags (3) = type 1 (UTF-8)
  writeUint32BE(payload, 0, 1);
  // locale (4 bytes = 0)
  writeUint32BE(payload, 4, 0);
  payload.set(encoded, 8);
  return makeBox("data", payload);
}

function buildCleanUdtaBox(metadata?: SeoMetadata): Uint8Array | null {
  if (!metadata) return null;
  const items: Uint8Array[] = [];

  const title = metadata.title.trim();
  const author = metadata.author.trim();
  const description = metadata.description.trim();
  const subject = metadata.subject.trim();
  const tags = metadata.tags
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .join("; ");

  // 0xA9 = © in Latin-1
  if (title) items.push(makeBoxBytes([0xa9, 0x6e, 0x61, 0x6d], makeItunesDataAtom(title))); // ©nam
  if (author) items.push(makeBoxBytes([0xa9, 0x41, 0x52, 0x54], makeItunesDataAtom(author))); // ©ART
  if (description) items.push(makeBoxBytes([0xa9, 0x63, 0x6d, 0x74], makeItunesDataAtom(description))); // ©cmt
  if (subject) items.push(makeBoxBytes([0xa9, 0x67, 0x65, 0x6e], makeItunesDataAtom(subject))); // ©gen
  if (tags) items.push(makeBox("keyw", makeItunesDataAtom(tags)));

  if (items.length === 0) return null;

  const ilst = makeBox("ilst", concatUint8Arrays(items));

  // hdlr box for meta ('mdir' / 'appl')
  const hdlrPayload = new Uint8Array(25);
  // version/flags = 0 (bytes 0..3)
  // pre_defined = 0 (bytes 4..7)
  // handler_type = 'mdir' (bytes 8..11)
  hdlrPayload[8] = 0x6d;
  hdlrPayload[9] = 0x64;
  hdlrPayload[10] = 0x69;
  hdlrPayload[11] = 0x72;
  // manufacturer = 'appl' (bytes 12..15)
  hdlrPayload[12] = 0x61;
  hdlrPayload[13] = 0x70;
  hdlrPayload[14] = 0x70;
  hdlrPayload[15] = 0x6c;
  const hdlr = makeBox("hdlr", hdlrPayload);

  // meta is a FullBox: 4 zero bytes + children
  const metaPayload = concatUint8Arrays([new Uint8Array(4), hdlr, ilst]);
  const meta = makeBox("meta", metaPayload);

  return makeBox("udta", meta);
}

function serializeIsoBox(box: IsoBox): Uint8Array {
  let payload: Uint8Array;
  if (box.children) {
    const childBuffers = box.children.map((child) => serializeIsoBox(child));
    payload = concatUint8Arrays(childBuffers);
  } else {
    payload = box.data;
  }

  if (box.headerSize === 16) {
    const total = 16 + payload.length;
    const out = new Uint8Array(total);
    writeUint32BE(out, 0, 1);
    for (let i = 0; i < 4; i++) {
      out[4 + i] = box.type.charCodeAt(i) & 0xff;
    }
    writeUint64BE(out, 8, total);
    out.set(payload, 16);
    return out;
  }

  return makeBox(box.type, payload);
}

function stripBoxTree(box: IsoBox, udtaToInject: Uint8Array | null): IsoBox | null {
  if (STRIP_BOXES.has(box.type)) {
    return null;
  }

  if (!box.children) {
    return box;
  }

  const keptChildren: IsoBox[] = [];
  for (const child of box.children) {
    const cleaned = stripBoxTree(child, null);
    if (cleaned) keptChildren.push(cleaned);
  }

  if (box.type === "moov" && udtaToInject) {
    keptChildren.push({
      type: "udta",
      origOffset: 0,
      origSize: udtaToInject.length,
      headerSize: 8,
      data: udtaToInject.slice(8),
    });
  }

  return {
    ...box,
    children: keptChildren,
  };
}

interface MdatShift {
  origStart: number;
  origEnd: number;
  delta: number;
}

function shiftChunkOffsets(box: IsoBox, shifts: MdatShift[]): void {
  if (box.children) {
    for (const child of box.children) {
      shiftChunkOffsets(child, shifts);
    }
    return;
  }

  if (box.type === "stco" && box.data.length >= 8) {
    const count = readUint32BE(box.data, 4);
    for (let i = 0; i < count; i++) {
      const pos = 8 + i * 4;
      if (pos + 4 > box.data.length) break;
      const oldOffset = readUint32BE(box.data, pos);
      const match = shifts.find(
        (s) => oldOffset >= s.origStart && oldOffset < s.origEnd
      );
      if (match && match.delta !== 0) {
        writeUint32BE(box.data, pos, oldOffset + match.delta);
      }
    }
  } else if (box.type === "co64" && box.data.length >= 8) {
    const count = readUint32BE(box.data, 4);
    for (let i = 0; i < count; i++) {
      const pos = 8 + i * 8;
      if (pos + 8 > box.data.length) break;
      const oldOffset = readUint64BE(box.data, pos);
      const match = shifts.find(
        (s) => oldOffset >= s.origStart && oldOffset < s.origEnd
      );
      if (match && match.delta !== 0) {
        writeUint64BE(box.data, pos, oldOffset + match.delta);
      }
    }
  }
}

/**
 * Strips all metadata atoms (udta, meta, uuid, c2pa, jumb, XMP, free, skip, wide)
 * from an MP4/MOV file, injects clean SEO metadata into `moov/udta/meta/ilst`,
 * and updates `stco`/`co64` chunk offsets so playback remains 100% intact.
 */
export function cleanAndInjectMp4(
  inputBytes: Uint8Array,
  metadata?: SeoMetadata
): Uint8Array {
  const topBoxes = parseIsoBoxes(inputBytes, 0, inputBytes.length, 0);
  if (topBoxes.length === 0) {
    throw new Error("Could not parse MP4/MOV container boxes.");
  }

  const udtaToInject = buildCleanUdtaBox(metadata);
  const cleanedTop: IsoBox[] = [];

  for (const box of topBoxes) {
    const cleaned = stripBoxTree(box, udtaToInject);
    if (cleaned) cleanedTop.push(cleaned);
  }

  // First pass: compute new byte offsets for every top-level box
  const serializedTop = cleanedTop.map((box) => serializeIsoBox(box));
  const mdatShifts: MdatShift[] = [];
  let runningOffset = 0;

  for (let i = 0; i < cleanedTop.length; i++) {
    const box = cleanedTop[i];
    const newLen = serializedTop[i].length;
    if (box.type === "mdat") {
      mdatShifts.push({
        origStart: box.origOffset,
        origEnd: box.origOffset + box.origSize,
        delta: runningOffset - box.origOffset,
      });
    }
    runningOffset += newLen;
  }

  // Second pass: adjust stco / co64 chunk offsets inside moov if any mdat shifted
  const hasShift = mdatShifts.some((s) => s.delta !== 0);
  if (hasShift) {
    for (let i = 0; i < cleanedTop.length; i++) {
      if (cleanedTop[i].type === "moov") {
        shiftChunkOffsets(cleanedTop[i], mdatShifts);
        serializedTop[i] = serializeIsoBox(cleanedTop[i]);
      }
    }
  }

  return concatUint8Arrays(serializedTop);
}

// ---------------------------------------------------------------------------
// WebM / MKV (EBML) In-Place Void Scrubber
// ---------------------------------------------------------------------------

function readEbmlVint(
  bytes: Uint8Array,
  offset: number,
  maskLeadingBit: boolean
): { value: number; length: number } | null {
  if (offset >= bytes.length) return null;
  const first = bytes[offset];
  if (first === 0) return null;

  let length = 1;
  let mask = 0x80;
  while (length <= 8 && (first & mask) === 0) {
    mask >>= 1;
    length++;
  }
  if (length > 8 || offset + length > bytes.length) return null;

  let value = maskLeadingBit ? first & ~mask : first;
  for (let i = 1; i < length; i++) {
    value = value * 256 + bytes[offset + i];
  }

  return { value, length };
}

function overwriteWithEbmlVoid(
  bytes: Uint8Array,
  start: number,
  totalLength: number
): void {
  if (totalLength < 2) return;
  bytes[start] = 0xec; // EBML Void ID
  const payloadLen = totalLength - 2;
  if (payloadLen <= 126) {
    bytes[start + 1] = 0x80 | payloadLen;
    bytes.fill(0, start + 2, start + totalLength);
  } else if (totalLength >= 9) {
    // 8-byte VINT size
    const size8 = totalLength - 9;
    bytes[start + 1] = 0x01;
    const hi = Math.floor(size8 / 0x100000000);
    const lo = size8 >>> 0;
    bytes[start + 2] = (hi >>> 16) & 0xff;
    bytes[start + 3] = (hi >>> 8) & 0xff;
    bytes[start + 4] = hi & 0xff;
    bytes[start + 5] = (lo >>> 24) & 0xff;
    bytes[start + 6] = (lo >>> 16) & 0xff;
    bytes[start + 7] = (lo >>> 8) & 0xff;
    bytes[start + 8] = lo & 0xff;
    bytes.fill(0, start + 9, start + totalLength);
  }
}

/**
 * Scrubs WebM/MKV metadata (`Tags`, `MuxingApp`, `WritingApp`, `Title`) by
 * overwriting those EBML elements with `Void` (`0xEC`) elements of identical
 * byte length so `SeekHead` and `Cues` offsets remain 100% valid.
 */
export function cleanWebm(inputBytes: Uint8Array): Uint8Array {
  const out = inputBytes.slice();

  let cursor = 0;
  // Find Segment (0x18538067)
  while (cursor < out.length) {
    const id = readEbmlVint(out, cursor, false);
    if (!id) break;
    const size = readEbmlVint(out, cursor + id.length, true);
    if (!size) break;

    const elemStart = cursor;
    const payloadStart = cursor + id.length + size.length;
    const elemEnd = Math.min(out.length, payloadStart + size.value);

    if (id.value === 0x18538067) {
      // Walk Segment children
      let segCursor = payloadStart;
      while (segCursor < elemEnd) {
        const childId = readEbmlVint(out, segCursor, false);
        if (!childId) break;
        const childSize = readEbmlVint(out, segCursor + childId.length, true);
        if (!childSize) break;

        const childHeaderLen = childId.length + childSize.length;
        const childPayloadStart = segCursor + childHeaderLen;
        const childTotalLen = Math.min(
          elemEnd - segCursor,
          childHeaderLen + childSize.value
        );

        // Tags (0x1254C367) -> Void
        if (childId.value === 0x1254c367) {
          overwriteWithEbmlVoid(out, segCursor, childTotalLen);
        } else if (childId.value === 0x1549a966) {
          // Info (0x1549A966) -> scrub MuxingApp (0x4D80), WritingApp (0x5741), Title (0x7BA9)
          let infoCursor = childPayloadStart;
          const infoEnd = segCursor + childTotalLen;
          while (infoCursor < infoEnd) {
            const infoId = readEbmlVint(out, infoCursor, false);
            if (!infoId) break;
            const infoSize = readEbmlVint(out, infoCursor + infoId.length, true);
            if (!infoSize) break;
            const infoTotalLen = Math.min(
              infoEnd - infoCursor,
              infoId.length + infoSize.length + infoSize.value
            );
            if (
              infoId.value === 0x4d80 ||
              infoId.value === 0x5741 ||
              infoId.value === 0x7ba9
            ) {
              overwriteWithEbmlVoid(out, infoCursor, infoTotalLen);
            }
            infoCursor += infoTotalLen;
          }
        }

        segCursor += childTotalLen;
      }
      break;
    }

    cursor = elemEnd > elemStart ? elemEnd : elemStart + 1;
  }

  return out;
}

export async function processVideoFile(
  file: File,
  metadata: SeoMetadata
): Promise<{ blob: Blob; filename: string; container: VideoContainer }> {
  const container = detectVideoContainer(file);
  const safeFilename = sanitizeVideoFilename(
    metadata.filename || file.name,
    container
  );
  const inputBytes = new Uint8Array(await file.arrayBuffer());

  const outputBytes =
    container === "webm"
      ? cleanWebm(inputBytes)
      : cleanAndInjectMp4(inputBytes, metadata);

  const mimeType =
    container === "webm"
      ? "video/webm"
      : container === "mov"
      ? "video/quicktime"
      : "video/mp4";

  return {
    blob: new Blob([outputBytes as Uint8Array<ArrayBuffer>], {
      type: mimeType,
    }),
    filename: safeFilename,
    container,
  };
}

/**
 * Extracts a crisp JPEG frame from an object-URL video in the browser so
 * Gemini Vision can analyze video content for SEO metadata generation.
 */
export async function extractVideoThumbnailJpeg(
  videoUrl: string
): Promise<File> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = videoUrl;

    const cleanup = () => {
      video.removeAttribute("src");
      video.load();
    };

    video.onloadeddata = () => {
      const targetTime =
        video.duration && Number.isFinite(video.duration) && video.duration > 0.4
          ? Math.min(1.0, video.duration * 0.25)
          : 0;

      const capture = () => {
        try {
          const width = Math.min(1280, video.videoWidth || 1280);
          const scale = video.videoWidth ? width / video.videoWidth : 1;
          const height = Math.max(1, Math.round((video.videoHeight || 720) * scale));

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            cleanup();
            reject(new Error("Could not create canvas context for video frame."));
            return;
          }
          ctx.drawImage(video, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              cleanup();
              if (!blob) {
                reject(new Error("Failed to encode video keyframe as JPEG."));
                return;
              }
              resolve(new File([blob], "video-keyframe.jpg", { type: "image/jpeg" }));
            },
            "image/jpeg",
            0.88
          );
        } catch (err) {
          cleanup();
          reject(err instanceof Error ? err : new Error("Failed capturing frame."));
        }
      };

      if (targetTime > 0) {
        video.onseeked = capture;
        video.currentTime = targetTime;
      } else {
        capture();
      }
    };

    video.onerror = () => {
      cleanup();
      reject(new Error("Could not decode video to capture preview frame."));
    };
  });
}
