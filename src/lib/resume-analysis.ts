import type { AnalyzeResponse } from "@/lib/types";

const ACTION_VERBS = [
  "achieved",
  "built",
  "created",
  "delivered",
  "designed",
  "developed",
  "drove",
  "executed",
  "implemented",
  "improved",
  "increased",
  "launched",
  "led",
  "managed",
  "optimized",
  "reduced",
  "resolved",
  "scaled",
  "streamlined",
];

const TARGET_SECTIONS = [
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "certifications",
] as const;

const TECH_KEYWORDS = [
  "react",
  "next.js",
  "typescript",
  "javascript",
  "node.js",
  "python",
  "sql",
  "aws",
  "docker",
  "kubernetes",
  "graphql",
  "rest",
  "tailwind",
  "figma",
  "product management",
  "data analysis",
  "leadership",
  "agile",
  "ci/cd",
  "testing",
];

const WEAK_WORDS = [
  "responsible for",
  "helped with",
  "worked on",
  "assisted with",
  "various tasks",
  "hardworking",
  "team player",
  "go-getter",
];

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function uniqueTop(items: string[], max = 8) {
  return Array.from(new Set(items)).slice(0, max);
}

function includesWholeWord(text: string, phrase: string) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`\\b${escaped}\\b`, "i");
  return regex.test(text);
}

export function analyzeResume(rawResumeText: string): AnalyzeResponse {
  const text = rawResumeText.replace(/\s+/g, " ").trim();
  const lower = text.toLowerCase();
  const lines = rawResumeText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const wordCount = text ? text.split(/\s+/).length : 0;

  let score = 0;
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const suggestions: string[] = [];

  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text);
  const hasPhone = /(\+?\d[\d\s().-]{7,}\d)/.test(text);
  const hasLinkedIn = /linkedin\.com\/in\//i.test(text);
  if (hasEmail && hasPhone) {
    score += 8;
    strengths.push("Contact details appear complete (email and phone found).");
  } else {
    weaknesses.push("Contact details seem incomplete.");
    suggestions.push("Add a professional email and phone number at the top.");
  }
  if (hasLinkedIn) {
    score += 3;
    strengths.push("LinkedIn profile is included.");
  } else {
    suggestions.push("Include a LinkedIn profile URL to improve recruiter trust.");
  }

  const sectionHits = TARGET_SECTIONS.filter((section) => includesWholeWord(lower, section));
  score += sectionHits.length * 4;
  if (sectionHits.length >= 4) {
    strengths.push(`Strong structure with key sections: ${sectionHits.join(", ")}.`);
  } else {
    weaknesses.push("Resume structure is missing several key sections.");
    suggestions.push(
      "Use clear section headings for Summary, Experience, Education, Skills, and Projects.",
    );
  }

  if (wordCount >= 220 && wordCount <= 850) {
    score += 12;
    strengths.push("Resume length is in a healthy range.");
  } else if (wordCount < 220) {
    weaknesses.push("Resume appears too short to show depth.");
    suggestions.push("Expand impact and project details to better demonstrate outcomes.");
  } else {
    weaknesses.push("Resume appears too long and may reduce readability.");
    suggestions.push("Trim repetitive content and keep the most relevant achievements.");
  }

  const bulletCount = lines.filter((line) => /^[-*•]/.test(line)).length;
  if (bulletCount >= 6) {
    score += 8;
    strengths.push("Experience is formatted with readable bullet points.");
  } else {
    weaknesses.push("Limited bullet usage may reduce scanability.");
    suggestions.push("Use concise bullet points for achievements in each role.");
  }

  const actionVerbHits = ACTION_VERBS.reduce((count, verb) => {
    const matches = lower.match(new RegExp(`\\b${verb}\\b`, "g"));
    return count + (matches?.length ?? 0);
  }, 0);
  if (actionVerbHits >= 8) {
    score += 14;
    strengths.push("Strong use of action-oriented language.");
  } else if (actionVerbHits >= 4) {
    score += 8;
    strengths.push("Action verbs are present in several bullet points.");
    suggestions.push("Increase strong action verbs at the start of each achievement bullet.");
  } else {
    weaknesses.push("Bullets rely on weak or passive phrasing.");
    suggestions.push("Start more bullets with strong action verbs such as Led, Built, or Optimized.");
  }

  const metricMatches = lower.match(/\b\d+(\.\d+)?\s?(%|k|m|x|hours|days|weeks|months|years)?\b/g);
  const metricCount = metricMatches?.length ?? 0;
  if (metricCount >= 5) {
    score += 18;
    strengths.push("Achievements are supported by measurable outcomes.");
  } else if (metricCount >= 2) {
    score += 10;
    weaknesses.push("Some metrics are present, but impact could be quantified more consistently.");
    suggestions.push("Add numeric results (percentages, revenue, time saved, volume) per role.");
  } else {
    weaknesses.push("Impact statements lack measurable outcomes.");
    suggestions.push("Quantify results in each role with clear numbers and outcomes.");
  }

  const weakWordHits = WEAK_WORDS.filter((phrase) => lower.includes(phrase));
  if (weakWordHits.length > 0) {
    score -= weakWordHits.length * 2;
    weaknesses.push("Several generic phrases weaken achievement clarity.");
    suggestions.push("Replace generic phrases with concrete actions and outcomes.");
  }

  const keywordsDetected = TECH_KEYWORDS.filter((keyword) => includesWholeWord(lower, keyword));
  if (keywordsDetected.length >= 8) {
    score += 12;
    strengths.push("Strong keyword coverage for technical and role-relevant terms.");
  } else if (keywordsDetected.length >= 4) {
    score += 8;
    strengths.push("Good role-related keyword coverage.");
    suggestions.push("Add more role-relevant tools and technologies to improve discoverability.");
  } else {
    weaknesses.push("Low keyword coverage may hurt ATS matching.");
    suggestions.push("Add a focused skills section with tools, platforms, and domain keywords.");
  }

  if (text.length > 12000) {
    score -= 6;
    weaknesses.push("Very long content can reduce recruiter readability.");
  }

  return {
    score: clamp(Math.round(score), 0, 100),
    strengths: uniqueTop(strengths, 6),
    weaknesses: uniqueTop(weaknesses, 6),
    suggestions: uniqueTop(suggestions, 8),
    keywordsDetected: uniqueTop(keywordsDetected, 15),
  };
}
