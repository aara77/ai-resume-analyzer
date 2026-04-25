import { NextResponse } from "next/server";
import mammoth from "mammoth";
import type { ExtractResumeResponse } from "@/lib/types";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const SUPPORTED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
]);

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

function serverError(message: string) {
  return NextResponse.json({ error: message }, { status: 500 });
}

function hasSupportedExtension(fileName: string) {
  const lower = fileName.toLowerCase();
  return lower.endsWith(".pdf") || lower.endsWith(".docx");
}

function isSupportedMimeType(mimeType: string) {
  if (!mimeType) return true;
  const normalized = mimeType.toLowerCase().split(";")[0].trim();
  return SUPPORTED_MIME_TYPES.has(normalized);
}

function hasPdfSignature(buffer: Buffer) {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

function hasZipSignature(buffer: Buffer) {
  if (buffer.length < 4) return false;
  const header = buffer.subarray(0, 4);
  return (
    (header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04) ||
    (header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x05 && header[3] === 0x06) ||
    (header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x07 && header[3] === 0x08)
  );
}

function normalizeExtractedText(raw: string) {
  const cleanLine = (line: string) =>
    line
      .replace(/\s+/g, " ")
      .replace(/\s+([,.;:!?])/g, "$1")
      .replace(/([(/])\s+/g, "$1")
      .replace(/\s+([)])/g, "$1")
      .replace(/\b(?:[A-Za-z]\s+){2,}[A-Za-z]\b/g, (match) => match.replace(/\s+/g, ""))
      .trim();

  return raw
    .replace(/\u0000/g, "")
    .replace(/\r/g, "")
    .replace(/[\uE000-\uF8FF]/g, "")
    .split("\n")
    .map(cleanLine)
    .filter(Boolean)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function qualityScore(text: string) {
  const compact = text.replace(/\s+/g, "");
  if (compact.length < 80) return 0;
  const tokens = text.split(/\s+/).filter(Boolean);

  const nonAsciiCount = (compact.match(/[^\x20-\x7E]/g) ?? []).length;
  const nonAsciiRatio = nonAsciiCount / compact.length;

  const uppercaseGCount = (compact.match(/G/g) ?? []).length;
  const uppercaseGRatio = uppercaseGCount / compact.length;

  const noisySymbolCount = (compact.match(/[■●▲▼◆◄►↑↓□○]/g) ?? []).length;
  const noisySymbolRatio = noisySymbolCount / compact.length;

  const characterFreq: Record<string, number> = {};
  for (const ch of compact) {
    characterFreq[ch] = (characterFreq[ch] ?? 0) + 1;
  }
  const maxFreq = Object.values(characterFreq).reduce((max, count) => Math.max(max, count), 0);
  const dominantCharRatio = maxFreq / compact.length;

  const alphaNumCount = (compact.match(/[A-Za-z0-9]/g) ?? []).length;
  const alphaNumRatio = alphaNumCount / compact.length;
  const shortTokenRatio =
    tokens.length > 0 ? tokens.filter((token) => token.length <= 2).length / tokens.length : 0;
  const veryLongTokenRatio =
    tokens.length > 0 ? tokens.filter((token) => token.length >= 18).length / tokens.length : 0;
  const denseConcatPatternCount = (text.match(/[a-z]{5,}[A-Z][a-z]+/g) ?? []).length;

  let score = 100;
  score -= Math.min(nonAsciiRatio * 600, 40);
  score -= Math.min(noisySymbolRatio * 2500, 35);
  score -= Math.min(uppercaseGRatio * 250, 25);
  score -= Math.min(dominantCharRatio * 170, 25);
  score -= Math.min(shortTokenRatio * 140, 35);
  score -= Math.min(veryLongTokenRatio * 170, 25);
  score -= Math.min(denseConcatPatternCount * 4, 20);
  score += Math.max((alphaNumRatio - 0.55) * 35, -15);

  return Math.max(0, Math.min(100, Math.round(score)));
}

function qualityLevel(score: number) {
  if (score >= 70) return "good";
  if (score >= 45) return "medium";
  return "low";
}

function qualityWarning(level: "good" | "medium" | "low", isPdf: boolean) {
  if (level === "good") return undefined;
  if (level === "medium") {
    return "Extracted text may need quick cleanup before analysis.";
  }
  if (isPdf) {
    return "PDF text quality looks poor. You can still use it, review/edit it, or run OCR fallback.";
  }
  return "Extracted text quality looks poor. Review and edit before analysis for best results.";
}

type Pdf2JsonRun = { T?: string };
type Pdf2JsonText = { x?: number; y?: number; w?: number; R?: Pdf2JsonRun[] };
type Pdf2JsonPage = { Texts?: Pdf2JsonText[] };
type Pdf2JsonOutput = { Pages?: Pdf2JsonPage[] };

function decodePdfToken(token: string) {
  try {
    return decodeURIComponent(token.replace(/\+/g, "%20"));
  } catch {
    return token;
  }
}

function reconstructPageText(page: Pdf2JsonPage) {
  const texts = (page.Texts ?? [])
    .map((item) => {
      const value = (item.R ?? [])
        .map((run) => (typeof run.T === "string" ? decodePdfToken(run.T) : ""))
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      return {
        x: typeof item.x === "number" ? item.x : 0,
        y: typeof item.y === "number" ? item.y : 0,
        w: typeof item.w === "number" ? item.w : Math.max(value.length * 0.4, 0.4),
        text: value,
      };
    })
    .filter((item) => item.text.length > 0)
    .sort((a, b) => (Math.abs(a.y - b.y) < 0.001 ? a.x - b.x : a.y - b.y));

  const lines: Array<{ y: number; items: typeof texts }> = [];
  for (const item of texts) {
    let targetLine = lines.find((line) => Math.abs(line.y - item.y) <= 0.42);
    if (!targetLine) {
      targetLine = { y: item.y, items: [] as typeof texts };
      lines.push(targetLine);
    }
    targetLine.items.push(item);
  }

  const orderedLines = lines.sort((a, b) => a.y - b.y).map((line) => {
    const items = [...line.items].sort((a, b) => a.x - b.x);
    const parts: string[] = [];
    let prevEnd = 0;

    for (const item of items) {
      const gap = item.x - prevEnd;
      const prev = parts.length > 0 ? parts[parts.length - 1] : "";
      const needsSpace =
        parts.length > 0 &&
        gap > 0.55 &&
        !prev.endsWith("-") &&
        !item.text.startsWith(",") &&
        !item.text.startsWith(".") &&
        !item.text.startsWith(":") &&
        !item.text.startsWith(";");

      if (needsSpace) {
        parts.push(` ${item.text}`);
      } else {
        parts.push(item.text);
      }
      prevEnd = item.x + item.w;
    }

    return parts.join("").trim();
  });

  return orderedLines.filter(Boolean).join("\n");
}

function reconstructPdfTextFromData(pdfData: unknown) {
  if (typeof pdfData !== "object" || pdfData === null) return "";
  const data = pdfData as Pdf2JsonOutput;
  const pages = data.Pages ?? [];
  const pageTexts = pages.map(reconstructPageText).filter(Boolean);
  return pageTexts.join("\n\n----------------Page Break----------------\n\n");
}

async function extractPdfText(buffer: Buffer) {
  const pdf2JsonModule = await import("pdf2json");
  const PDFParserCtor = (
    pdf2JsonModule as unknown as { PDFParser?: new (...args: unknown[]) => unknown; default?: new (...args: unknown[]) => unknown }
  ).PDFParser
    ? (pdf2JsonModule as unknown as { PDFParser: new (...args: unknown[]) => unknown }).PDFParser
    : (pdf2JsonModule as unknown as { default: new (...args: unknown[]) => unknown }).default;

  return new Promise<{ layoutText: string; rawText: string }>((resolve, reject) => {
    const parser = new PDFParserCtor(null, true) as {
      on: (event: string, handler: (data: unknown) => void) => void;
      parseBuffer: (pdfBuffer: Buffer) => void;
      getRawTextContent: () => string;
      destroy?: () => void;
    };

    parser.on("pdfParser_dataError", (errData: unknown) => {
      const parserError =
        typeof errData === "object" &&
        errData !== null &&
        "parserError" in errData &&
        (errData as { parserError?: Error }).parserError instanceof Error
          ? (errData as { parserError: Error }).parserError
          : errData instanceof Error
            ? errData
            : new Error("Unknown PDF parse error");
      reject(parserError);
    });

    parser.on("pdfParser_dataReady", (pdfData: unknown) => {
      try {
        const layoutAwareText = reconstructPdfTextFromData(pdfData);
        const rawText = parser.getRawTextContent();
        resolve({ layoutText: layoutAwareText, rawText });
      } catch (error) {
        reject(error instanceof Error ? error : new Error("Unable to read extracted PDF text"));
      } finally {
        parser.destroy?.();
      }
    });

    parser.parseBuffer(buffer);
  });
}

async function extractDocxText(buffer: Buffer) {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("Body must be multipart/form-data.");
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return badRequest('Form must include a file field named "file".');
  }

  const file = fileEntry;
  if (!hasSupportedExtension(file.name)) {
    return badRequest("Only .pdf and .docx files are supported.");
  }
  if (file.size === 0) {
    return badRequest("Uploaded file is empty.");
  }
  if (file.size > MAX_FILE_BYTES) {
    return badRequest(`File size must be at most ${MAX_FILE_BYTES / (1024 * 1024)}MB.`);
  }

  if (!isSupportedMimeType(file.type)) {
    return badRequest("Unsupported file type. Please upload a PDF or DOCX file.");
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const isPdf = file.name.toLowerCase().endsWith(".pdf");
    const isDocx = file.name.toLowerCase().endsWith(".docx");

    if (isPdf && !hasPdfSignature(buffer)) {
      return badRequest("The uploaded file does not appear to be a valid PDF.");
    }
    if (isDocx && !hasZipSignature(buffer)) {
      return badRequest("The uploaded file does not appear to be a valid DOCX file.");
    }

    let text = "";
    if (isPdf) {
      const parsed = await extractPdfText(buffer);
      const normalizedLayout = normalizeExtractedText(parsed.layoutText);
      const normalizedRaw = normalizeExtractedText(parsed.rawText);
      const layoutScore = qualityScore(normalizedLayout);
      const rawScore = qualityScore(normalizedRaw);
      text = layoutScore >= rawScore ? normalizedLayout : normalizedRaw;
    } else {
      text = normalizeExtractedText(await extractDocxText(buffer));
    }

    if (text.length < 20) {
      return badRequest(
        "Could not extract enough text. If this is a scanned PDF, paste text directly or upload a text-based file.",
      );
    }

    const score = qualityScore(text);
    const quality = qualityLevel(score);

    const response: ExtractResumeResponse = {
      text,
      fileName: file.name,
      chars: text.length,
      quality,
      qualityScore: score,
      warning: qualityWarning(quality, isPdf),
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    if (message.includes("password")) {
      return badRequest("Password-protected files are not supported.");
    }
    if (message.includes("invalid") || message.includes("format")) {
      return badRequest("The uploaded file appears invalid or corrupted.");
    }
    const detail =
      error instanceof Error && error.message
        ? error.message.replace(/\s+/g, " ").trim().slice(0, 180)
        : "unknown parser error";
    return serverError(`Failed to extract text from the uploaded file (${detail}).`);
  }
}
