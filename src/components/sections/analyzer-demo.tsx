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

import { motion, AnimatePresence } from "framer-motion";

function AnimatedScore({ score }: { score: number }) {
  return (
    <div className="relative flex items-center justify-center h-32 w-32">
      <svg className="h-full w-full" viewBox="0 0 100 100">
        <circle
          className="text-[var(--line)] stroke-current"
          strokeWidth="8"
          cx="50"
          cy="50"
          r="40"
          fill="transparent"
        ></circle>
        <motion.circle
          className="text-[var(--primary)] stroke-current"
          strokeWidth="8"
          strokeLinecap="round"
          cx="50"
          cy="50"
          r="40"
          fill="transparent"
          initial={{ strokeDasharray: "0 251.2" }}
          animate={{ strokeDasharray: `${(score / 100) * 251.2} 251.2` }}
          transition={{ duration: 1.5, ease: "easeOut", delay: 0.5 }}
        ></motion.circle>
      </svg>
      <motion.span 
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 1 }}
        className="absolute text-3xl font-black text-[var(--foreground)]"
      >
        {score}%
      </motion.span>
    </div>
  );
}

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
    <Section id="analyzer-demo" className="py-24">
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="animate-in rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 shadow-premium" style={{ animationDelay: "0.1s" }}>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--foreground)]">Run Analyzer</h2>
          <p className="mt-2 text-base text-[var(--muted-ink)]">
            Powered by advanced LLMs to detect ATS gaps and impact strength.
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

            <div className="space-y-3">
              <label className="block text-xs font-bold tracking-widest text-[var(--primary)] uppercase" htmlFor="resume-file">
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
                className="block w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--foreground)] transition-all focus:border-[var(--primary)] focus:ring-4 focus:ring-[var(--primary)]/10"
              />
              <p className="text-xs text-[var(--muted-ink)]">
                Max {MAX_FILE_SIZE_MB}MB. Supported formats: {ALLOWED_FILE_EXTENSIONS.join(", ")}.
              </p>
              {uploadProgress !== null ? (
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div
                    className="h-full bg-[var(--primary)] shadow-[0_0_10px_var(--primary)] transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              ) : null}
              {uploadMessage ? <p className="text-xs font-medium text-[var(--primary)]">{uploadMessage}</p> : null}
            </div>

            {extractionFeedback ? (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-muted)] p-4 text-xs text-[var(--foreground)]">
                <p className="font-semibold">
                  {extractionFeedback.source} | Quality: <span className="text-[var(--primary)] capitalize">{extractionFeedback.quality}</span> (
                  {extractionFeedback.score}/100)
                </p>
                {extractionFeedback.warning ? <p className="mt-1 opacity-70">{extractionFeedback.warning}</p> : null}
              </div>
            ) : null}

            {resumeFile?.name.toLowerCase().endsWith(".pdf") ? (
              <div className="rounded-xl border border-[var(--primary)]/20 bg-[var(--primary)]/5 p-4 text-sm text-[var(--primary)]">
                <p className="mb-3 font-medium">
                  PDF extraction can vary by font/encoding. If text looks broken, run OCR fallback.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleOcrFallbackAnalyze}
                  disabled={isLoading}
                  className="bg-white/50"
                >
                  {isLoading ? "Processing..." : "Run OCR Fallback"}
                </Button>
              </div>
            ) : null}

            {pendingLowQualityExtract ? (
              <div className="space-y-3 rounded-xl border border-[var(--champagne)]/30 bg-[var(--champagne)]/5 p-4 text-sm text-[var(--foreground)]">
                <p className="font-medium text-[var(--champagne)]">
                  Extraction quality is low. Review or try OCR fallback for better results.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={handleUseExtractedAnyway} className="bg-white/50">
                    Use Anyway
                  </Button>
                  <Button type="button" variant="outline" onClick={handleReviewAndEdit} className="bg-white/50">
                    Review/Edit
                  </Button>
                  {resumeFile?.name.toLowerCase().endsWith(".pdf") ? (
                    <Button type="button" variant="outline" onClick={handleOcrFallbackAnalyze} className="bg-white/50 border-[var(--primary)]/30 text-[var(--primary)]">
                Try OCR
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
              <p className="rounded-xl border border-[var(--danger-ink)]/20 bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-ink)] font-medium">
                {error}
              </p>
            ) : null}
          </form>
        </div>

        <div className="animate-in rounded-3xl border border-[var(--line)] bg-[var(--surface-muted)] p-8 shadow-premium" style={{ animationDelay: "0.2s" }}>
          <h3 className="font-display text-2xl font-bold text-[var(--foreground)]">Analysis Output</h3>
          {analysis ? (
            <div className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={downloadReport}
                disabled={isExporting}
                className="w-full bg-white sm:w-auto"
              >
                {isExporting ? "Preparing Report..." : "Download PDF Report"}
              </Button>
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            {analysis ? (
              <motion.div 
                key="results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mt-8 space-y-8 text-sm"
              >
                <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-8 shadow-premium text-center">
                  <AnimatedScore score={analysis.score} />
                  <p className="mt-4 text-xs font-bold tracking-widest text-[var(--muted-ink)] uppercase">Overall ATS Fit</p>
                </div>

                <div className="grid gap-6">
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                  >
                    <p className="mb-4 text-xs font-bold tracking-widest text-[var(--primary)] uppercase">STRENGTHS</p>
                    <ul className="space-y-3">
                      {analysis.strengths.length > 0 ? (
                        analysis.strengths.map((item, i) => (
                          <motion.li 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 + i * 0.05 }}
                            key={item} 
                            className="rounded-xl border border-[var(--line)] bg-white p-4 text-[var(--foreground)] shadow-sm"
                          >
                            {item}
                          </motion.li>
                        ))
                      ) : (
                        <li className="rounded-xl border border-[var(--line)] bg-white p-4 text-[var(--muted-ink)]">No major strengths detected yet.</li>
                      )}
                    </ul>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <p className="mb-4 text-xs font-bold tracking-widest text-[var(--champagne)] uppercase">WEAKNESSES</p>
                    <ul className="space-y-3">
                      {analysis.weaknesses.length > 0 ? (
                        analysis.weaknesses.map((item, i) => (
                          <motion.li 
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4 + i * 0.05 }}
                            key={item} 
                            className="rounded-xl border border-[var(--line)] bg-white p-4 text-[var(--foreground)] shadow-sm"
                          >
                            {item}
                          </motion.li>
                        ))
                      ) : (
                        <li className="rounded-xl border border-[var(--line)] bg-white p-4 text-[var(--muted-ink)]">No major weaknesses detected.</li>
                      )}
                    </ul>
                  </motion.div>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <p className="mb-4 text-xs font-bold tracking-widest text-[var(--accent)] uppercase">SUGGESTIONS</p>
                  <ul className="space-y-3">
                    {analysis.suggestions.length > 0 ? (
                      analysis.suggestions.map((item, i) => (
                        <motion.li 
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.6 + i * 0.05 }}
                          key={item} 
                          className="rounded-xl border border-[var(--line)] bg-white p-4 text-[var(--foreground)] shadow-sm"
                        >
                          {item}
                        </motion.li>
                      ))
                    ) : (
                      <li className="rounded-xl border border-[var(--line)] bg-white p-4 text-[var(--muted-ink)]">No suggestions available.</li>
                    )}
                  </ul>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 }}
                >
                  <p className="mb-4 text-xs font-bold tracking-widest text-[var(--foreground)] uppercase">
                    KEYWORDS DETECTED
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {analysis.keywordsDetected.length > 0 ? (
                      analysis.keywordsDetected.map((keyword, i) => (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.8 + i * 0.03 }}
                          key={keyword}
                          className="rounded-full border border-[var(--line)] bg-white px-4 py-2 text-xs font-bold text-[var(--primary)] shadow-sm"
                        >
                          {keyword}
                        </motion.span>
                      ))
                    ) : (
                      <span className="rounded-xl border border-[var(--line)] bg-white p-4 text-sm text-[var(--muted-ink)]">
                        No keyword matches detected.
                      </span>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div 
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-8 rounded-2xl border border-[var(--line)] bg-white/50 p-6 text-center text-sm text-[var(--muted-ink)] italic"
              >
                Submit your resume to see advanced AI analytics here.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Section>
  );
}
