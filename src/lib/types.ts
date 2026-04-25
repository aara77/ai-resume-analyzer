export type NavLink = {
  href: string;
  label: string;
};

export type Feature = {
  title: string;
  description: string;
};

export type Step = {
  title: string;
  description: string;
};

export type PricingTier = {
  name: string;
  price: string;
  description: string;
  features: string[];
  cta: string;
  popular?: boolean;
};

export type FaqItem = {
  question: string;
  answer: string;
};

export type AnalyzeRequestBody = {
  resumeText: string;
};

export type AnalyzeResponse = {
  score: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  keywordsDetected: string[];
};

export type ExtractionQuality = "good" | "medium" | "low";

export type ExtractResumeResponse = {
  text: string;
  fileName: string;
  chars: number;
  quality: ExtractionQuality;
  qualityScore: number;
  warning?: string;
};
