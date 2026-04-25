import OpenAI from "openai";
import { normalizeAnalyzeResponse } from "@/lib/analyze-normalize";
import type { AnalyzeResponse } from "@/lib/types";

const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

let openAIClient: OpenAI | null = null;

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  if (!openAIClient) {
    openAIClient = new OpenAI({ apiKey });
  }
  return openAIClient;
}

export async function analyzeResumeWithAI(resumeText: string): Promise<AnalyzeResponse | null> {
  const client = getOpenAIClient();
  if (!client) return null;

  const model = process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL;

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a strict resume analysis engine. Return only valid JSON with keys: score, strengths, weaknesses, suggestions, keywordsDetected. score must be 0-100. Arrays must contain concise strings.",
        },
        {
          role: "user",
          content: `Analyze this resume text:\n\n${resumeText}`,
        },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) return null;

    const parsed: unknown = JSON.parse(content);
    return normalizeAnalyzeResponse(parsed);
  } catch {
    return null;
  }
}
