"use client";

import { FormEvent, useMemo, useState } from "react";
import { Section } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { AnalyzeResponse, ExtractResumeResponse } from "@/lib/types";

const MIN_RESUME_CHARS = 60;
const MAX_FILE_SIZE_MB = 8;
const ALLOWED_FILE_EXTENSIONS = [".pdf", ".docx"];

function isAnalyzeResponse(value: unknown): value is AnalyzeResponse {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.score === "number" &&
    Array.isArray(candidate.strengths) &&
    Array.isArray(candidate.weaknesses) &&
    Array.isArray(candidate.suggestions) &&
    Array.isArray(candidate.keywordsDetected)
  );
}

function isExtractResumeResponse(value: unknown): value is ExtractResumeResponse {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.text === "string" &&
    typeof candidate.fileName === "string" &&
    typeof candidate.chars === "number" &&
    typeof candidate.qualityScore === "number" &&
    (candidate.quality === "good" || candidate.quality === "medium" || candidate.quality === "low")
  );
}

function normalizeClientText(raw: string) {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r/g, "")
    .replace(/[\uE000-\uF8FF]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

type ExtractionFeedback = {
  source: string;
  quality: "good" | "medium" | "low";
  score: number;
  warning?: string;
};

export function AnalyzerDemo() {
  const [targetRole, setTargetRole] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [extractionFeedback, setExtractionFeedback] = useState<ExtractionFeedback | null>(null);
  const [pendingLowQualityExtract, setPendingLowQualityExtract] =
    useState<ExtractResumeResponse | null>(null);

  const submittedText = useMemo(() => resumeText.trim(), [resumeText]);

  async function analyzeTextWithApi(inputText: string) {
    const payloadText = targetRole.trim()
      ? `Target role: ${targetRole.trim()}\n\n${inputText}`
      : inputText;

    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeText: payloadText }),
    });

    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : "Analysis failed. Please try again.";
      throw new Error(message);
    }
    if (!isAnalyzeResponse(payload)) {
      throw new Error("Unexpected response format from analyzer.");
    }

    setAnalysis(payload);
  }

  async function extractTextFromUpload(file: File) {
    return new Promise<ExtractResumeResponse>((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("POST", "/api/extract-resume-text");
      request.responseType = "json";

      request.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(percent);
        }
      };

      request.onload = () => {
        const fallbackError = "Failed to extract text from uploaded file.";
        let responsePayload: unknown = {};
        if (request.response && typeof request.response === "object") {
          responsePayload = request.response;
        } else if (request.responseText) {
          try {
            responsePayload = JSON.parse(request.responseText);
          } catch {
            responsePayload = {};
          }
        }

        if (request.status >= 200 && request.status < 300 && isExtractResumeResponse(responsePayload)) {
          resolve(responsePayload);
          return;
        }

        const payload = responsePayload as { error?: string };
        reject(new Error(payload.error || fallbackError));
      };

      request.onerror = () => {
        reject(new Error("Upload failed. Please check your network and try again."));
      };

      const data = new FormData();
      data.append("file", file);
      request.send(data);
    });
  }

  async function runPdfOcrFallback(file: File) {
    const [{ getDocument, GlobalWorkerOptions }, { createWorker }] = await Promise.all([
      import("pdfjs-dist"),
      import("tesseract.js"),
    ]);

    GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();

    const documentTask = getDocument({
      data: await file.arrayBuffer(),
      useWorkerFetch: false,
      isEvalSupported: false,
      disableFontFace: true,
    });
    const pdfDocument = await documentTask.promise;
    const totalPages = Math.min(pdfDocument.numPages, 3);

    const worker = await createWorker("eng");
    const chunks: string[] = [];
    try {
      for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
        setUploadMessage(`Running OCR on page ${pageNum}/${totalPages}...`);
        const page = await pdfDocument.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1.7 });

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Unable to initialize OCR canvas.");
        }

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;

        const result = await worker.recognize(canvas);
        chunks.push(result.data.text);
      }
    } finally {
      await worker.terminate();
      await pdfDocument.destroy();
    }

    return normalizeClientText(chunks.join("\n\n"));
  }

  async function analyzeInput(inputText: string) {
    if (inputText.length < MIN_RESUME_CHARS) {
      throw new Error(`Please provide at least ${MIN_RESUME_CHARS} characters of resume content.`);
    }
    await analyzeTextWithApi(inputText);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setUploadMessage(null);
    setUploadProgress(null);
    setPendingLowQualityExtract(null);
    setIsLoading(true);

    try {
      let analysisInput = submittedText;

      if (resumeFile) {
        const fileSizeMb = resumeFile.size / (1024 * 1024);
        const lowerName = resumeFile.name.toLowerCase();
        const validExt = lowerName.endsWith(".pdf") || lowerName.endsWith(".docx");
        if (!validExt) {
          throw new Error("Unsupported file type. Please upload a PDF or DOCX.");
        }
        if (fileSizeMb > MAX_FILE_SIZE_MB) {
          throw new Error(`File is too large. Please upload a file up to ${MAX_FILE_SIZE_MB}MB.`);
        }

        setUploadMessage(`Uploading ${resumeFile.name}...`);
        const extracted = await extractTextFromUpload(resumeFile);
        analysisInput = normalizeClientText(extracted.text);
        setResumeText(analysisInput);

        setExtractionFeedback({
          source: `Uploaded: ${extracted.fileName}`,
          quality: extracted.quality,
          score: extracted.qualityScore,
          warning: extracted.warning,
        });
        setUploadMessage(
          `Extracted ${extracted.chars} characters (${extracted.quality} quality).`,
        );

        if (extracted.quality === "low") {
          setPendingLowQualityExtract(extracted);
          setIsLoading(false);
          return;
        }
      } else {
        setExtractionFeedback({
          source: "Pasted text",
          quality: "good",
          score: 100,
        });
      }

      await analyzeInput(analysisInput);
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "Unable to process resume.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUseExtractedAnyway() {
    if (!pendingLowQualityExtract) return;
    setError(null);
    setIsLoading(true);
    try {
      const text = normalizeClientText(pendingLowQualityExtract.text);
      setResumeText(text);
      await analyzeInput(text);
      setPendingLowQualityExtract(null);
      setUploadMessage("Used low-quality extracted text for analysis.");
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "Unable to analyze extracted text.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleReviewAndEdit() {
    if (!pendingLowQualityExtract) return;
    setResumeText(normalizeClientText(pendingLowQualityExtract.text));
    setUploadMessage("Review/edit the extracted text, then click Analyze now.");
    setPendingLowQualityExtract(null);
  }

  async function handleOcrFallbackAnalyze() {
    if (!resumeFile || !resumeFile.name.toLowerCase().endsWith(".pdf")) return;
    setError(null);
    setIsLoading(true);
    setUploadProgress(null);
    try {
      const ocrText = await runPdfOcrFallback(resumeFile);
      setResumeText(ocrText);
      setExtractionFeedback({
        source: `OCR fallback: ${resumeFile.name}`,
        quality: "medium",
        score: 55,
        warning: "OCR text may include minor recognition errors. Review if needed.",
      });
      await analyzeInput(ocrText);
      setPendingLowQualityExtract(null);
      setUploadMessage("OCR fallback completed and analyzed.");
    } catch (ocrError) {
      setError(
        ocrError instanceof Error
          ? ocrError.message
          : "OCR fallback failed. Please paste text manually.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function downloadReport() {
    if (!analysis) return;

    setIsExporting(true);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 48;
      const contentWidth = pageWidth - marginX * 2;
      const bottomSafeY = pageHeight - 52;

      let y = 56;
      const ensureSpace = (required = 24) => {
        if (y + required > bottomSafeY) {
          doc.addPage();
          y = 56;
        }
      };

      const drawTitle = (text: string) => {
        ensureSpace(30);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.setTextColor(17, 36, 59);
        doc.text(text, marginX, y);
        y += 24;
      };

      const drawSubMeta = (text: string) => {
        ensureSpace(20);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(70, 96, 130);
        doc.text(text, marginX, y);
        y += 18;
      };

      const drawSection = (title: string, items: string[]) => {
        ensureSpace(30);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(13, 53, 104);
        doc.text(title, marginX, y);
        y += 16;

        if (items.length === 0) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(10);
          doc.setTextColor(53, 91, 133);
          doc.text("No items available.", marginX, y);
          y += 16;
          return;
        }

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(53, 91, 133);

        for (const item of items) {
          const wrapped = doc.splitTextToSize(`- ${item}`, contentWidth);
          ensureSpace(wrapped.length * 14 + 4);
          doc.text(wrapped, marginX, y);
          y += wrapped.length * 14 + 2;
        }
      };

      const drawKeywords = (keywords: string[]) => {
        ensureSpace(30);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(13, 53, 104);
        doc.text("Keywords Detected", marginX, y);
        y += 16;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(53, 91, 133);
        const keywordLine = keywords.length > 0 ? keywords.join(", ") : "No keywords detected.";
        const wrapped = doc.splitTextToSize(keywordLine, contentWidth);
        ensureSpace(wrapped.length * 14 + 4);
        doc.text(wrapped, marginX, y);
        y += wrapped.length * 14 + 2;
      };

      drawTitle("Resume Analysis Report");
      drawSubMeta(`Generated: ${new Date().toLocaleString()}`);
      drawSubMeta(`Target Role: ${targetRole.trim() || "Not specified"}`);
      drawSubMeta(`ATS Fit Score: ${analysis.score}%`);

      y += 8;
      drawSection("Strengths", analysis.strengths);
      y += 6;
      drawSection("Weaknesses", analysis.weaknesses);
      y += 6;
      drawSection("Suggestions", analysis.suggestions);
      y += 6;
      drawKeywords(analysis.keywordsDetected);

      const safeRole = (targetRole.trim() || "resume")
        .replace(/[^a-z0-9]+/gi, "-")
        .toLowerCase();
      doc.save(`resume-analysis-${safeRole}.pdf`);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <Section id="analyzer-demo" className="py-14">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-lg border border-[var(--line)] bg-white p-6 shadow-[0_8px_24px_rgba(17,36,59,0.06)]">
          <h2 className="font-display text-2xl font-semibold text-[#082a55]">Try the analyzer</h2>
          <p className="mt-2 text-sm text-[#355b85]">
            Upload PDF or DOCX, or paste resume text to run live API-based analysis.
          </p>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <Input
              placeholder="Target role (e.g. Product Designer)"
              value={targetRole}
              onChange={(event) => setTargetRole(event.target.value)}
            />
            <Textarea
              rows={8}
              placeholder="Paste your resume summary or bullet points here..."
              value={resumeText}
              onChange={(event) => setResumeText(event.target.value)}
            />

            <div className="space-y-2">
              <label className="block text-xs font-semibold tracking-wide text-[#0d3568]" htmlFor="resume-file">
                RESUME FILE (PDF or DOCX)
              </label>
              <input
                id="resume-file"
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => {
                  const selected = event.target.files?.[0] ?? null;
                  setResumeFile(selected);
                  setUploadProgress(null);
                  setPendingLowQualityExtract(null);
                  setUploadMessage(
                    selected
                      ? `Selected ${selected.name} (${(selected.size / (1024 * 1024)).toFixed(2)}MB).`
                      : null,
                  );
                }}
                className="block w-full rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm text-[#355b85]"
              />
              <p className="text-xs text-[#4d6f95]">
                Max {MAX_FILE_SIZE_MB}MB. Supported formats: {ALLOWED_FILE_EXTENSIONS.join(", ")}.
              </p>
              {uploadProgress !== null ? (
                <div className="h-2 w-full overflow-hidden rounded bg-[#dce8f8]">
                  <div
                    className="h-full bg-[var(--primary)] transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              ) : null}
              {uploadMessage ? <p className="text-xs text-[#1b5b97]">{uploadMessage}</p> : null}
            </div>

            {extractionFeedback ? (
              <div className="rounded-md border border-[#c7dbf8] bg-[#eef5ff] px-3 py-2 text-xs text-[#1f4f80]">
                <p>
                  {extractionFeedback.source} | Quality: {extractionFeedback.quality} (
                  {extractionFeedback.score}/100)
                </p>
                {extractionFeedback.warning ? <p className="mt-1">{extractionFeedback.warning}</p> : null}
              </div>
            ) : null}

            {resumeFile?.name.toLowerCase().endsWith(".pdf") ? (
              <div className="rounded-md border border-[#d7e5f8] bg-[#f3f8ff] px-3 py-3 text-sm text-[#245b95]">
                <p className="mb-2">
                  PDF extraction can vary by font/encoding. If text looks broken, run OCR fallback.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleOcrFallbackAnalyze}
                  disabled={isLoading}
                >
                  {isLoading ? "Processing..." : "Run OCR Fallback"}
                </Button>
              </div>
            ) : null}

            {pendingLowQualityExtract ? (
              <div className="space-y-2 rounded-md border border-[#f3d7a6] bg-[#fff9ef] px-3 py-3 text-sm text-[#805b1f]">
                <p>
                  Extraction quality is low. You can still continue, review/edit text first, or try OCR
                  fallback for this PDF.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={handleUseExtractedAnyway}>
                    Use Extracted Text Anyway
                  </Button>
                  <Button type="button" variant="outline" onClick={handleReviewAndEdit}>
                    Review/Edit Before Analysis
                  </Button>
                  {resumeFile?.name.toLowerCase().endsWith(".pdf") ? (
                    <Button type="button" variant="outline" onClick={handleOcrFallbackAnalyze}>
                      Try OCR Fallback
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
            >
              {isLoading ? "Analyzing..." : "Analyze now"}
            </Button>

            {error ? (
              <p className="rounded-md border border-[#f2b8b5] bg-[#fff2f1] px-3 py-2 text-sm text-[#9d2b26]">
                {error}
              </p>
            ) : null}
          </form>
        </div>

        <div className="rounded-lg border border-[var(--line)] bg-[#eff6ff] p-6">
          <h3 className="font-display text-xl font-semibold text-[#0d3568]">Analysis output</h3>
          {analysis ? (
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                onClick={downloadReport}
                disabled={isExporting}
                className="w-full sm:w-auto"
              >
                {isExporting ? "Preparing Report..." : "Download PDF Report"}
              </Button>
            </div>
          ) : null}

          {analysis ? (
            <div className="mt-4 space-y-4 text-sm text-[#355b85]">
              <div className="rounded-md bg-white px-3 py-2 text-[#113e76]">
                Estimated ATS fit: <strong>{analysis.score}%</strong>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-[#0d3568]">STRENGTHS</p>
                <ul className="space-y-2">
                  {analysis.strengths.length > 0 ? (
                    analysis.strengths.map((item) => (
                      <li key={item} className="rounded-md bg-white px-3 py-2">
                        {item}
                      </li>
                    ))
                  ) : (
                    <li className="rounded-md bg-white px-3 py-2">No major strengths detected yet.</li>
                  )}
                </ul>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-[#0d3568]">WEAKNESSES</p>
                <ul className="space-y-2">
                  {analysis.weaknesses.length > 0 ? (
                    analysis.weaknesses.map((item) => (
                      <li key={item} className="rounded-md bg-white px-3 py-2">
                        {item}
                      </li>
                    ))
                  ) : (
                    <li className="rounded-md bg-white px-3 py-2">No major weaknesses detected.</li>
                  )}
                </ul>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-[#0d3568]">SUGGESTIONS</p>
                <ul className="space-y-2">
                  {analysis.suggestions.length > 0 ? (
                    analysis.suggestions.map((item) => (
                      <li key={item} className="rounded-md bg-white px-3 py-2">
                        {item}
                      </li>
                    ))
                  ) : (
                    <li className="rounded-md bg-white px-3 py-2">No suggestions available.</li>
                  )}
                </ul>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-[#0d3568]">
                  KEYWORDS DETECTED
                </p>
                <div className="flex flex-wrap gap-2">
                  {analysis.keywordsDetected.length > 0 ? (
                    analysis.keywordsDetected.map((keyword) => (
                      <span
                        key={keyword}
                        className="rounded-md border border-[#c7dbf8] bg-white px-2 py-1 text-xs text-[#245b95]"
                      >
                        {keyword}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-md bg-white px-3 py-2 text-sm">
                      No keyword matches detected.
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-md bg-white px-3 py-2 text-sm text-[#355b85]">
              Submit your resume text to see score, strengths, weaknesses, suggestions, and
              keyword detection.
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
