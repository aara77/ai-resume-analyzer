import type { AnalyzeResponse } from "@/lib/types";

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function toUniqueStrings(value: unknown, max: number) {
  if (!Array.isArray(value)) return [];
  const sanitized = value
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
  return Array.from(new Set(sanitized)).slice(0, max);
}

export function normalizeAnalyzeResponse(value: unknown): AnalyzeResponse | null {
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as Record<string, unknown>;

  const numericScore =
    typeof candidate.score === "number" ? candidate.score : Number(candidate.score);
  if (!Number.isFinite(numericScore)) return null;

  return {
    score: clamp(Math.round(numericScore), 0, 100),
    strengths: toUniqueStrings(candidate.strengths, 6),
    weaknesses: toUniqueStrings(candidate.weaknesses, 6),
    suggestions: toUniqueStrings(candidate.suggestions, 8),
    keywordsDetected: toUniqueStrings(candidate.keywordsDetected, 15),
  };
}
