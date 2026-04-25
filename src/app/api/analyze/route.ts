import { NextResponse } from "next/server";
import { analyzeResumeWithAI } from "@/lib/ai-resume-analysis";
import { normalizeAnalyzeResponse } from "@/lib/analyze-normalize";
import { analyzeResume } from "@/lib/resume-analysis";
import type { AnalyzeRequestBody } from "@/lib/types";

const MAX_RESUME_CHARS = 15000;
const MIN_RESUME_CHARS = 60;
export const runtime = "nodejs";

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

function isAnalyzeRequestBody(value: unknown): value is AnalyzeRequestBody {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.resumeText === "string";
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return badRequest("Content-Type must be application/json.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Request body must be valid JSON.");
  }

  if (!isAnalyzeRequestBody(body)) {
    return badRequest('Body must contain a string field: "resumeText".');
  }

  const resumeText = body.resumeText.trim();
  if (resumeText.length < MIN_RESUME_CHARS) {
    return badRequest(`resumeText must be at least ${MIN_RESUME_CHARS} characters.`);
  }
  if (resumeText.length > MAX_RESUME_CHARS) {
    return badRequest(`resumeText must be at most ${MAX_RESUME_CHARS} characters.`);
  }

  const aiAnalysis = await analyzeResumeWithAI(resumeText);
  const ruleAnalysis = analyzeResume(resumeText);
  const analysis = normalizeAnalyzeResponse(aiAnalysis) ?? ruleAnalysis;

  return NextResponse.json(analysis, { status: 200 });
}
