import type { FaqItem, Feature, NavLink, PricingTier, Step } from "@/lib/types";

export const NAV_LINKS: NavLink[] = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export const FEATURES: Feature[] = [
  {
    title: "ATS Fit Scoring",
    description:
      "Compare your resume against role-specific requirements with one clarity score.",
  },
  {
    title: "Impact Bullet Rewrite",
    description:
      "Turn task-heavy bullet points into measurable achievements with better phrasing.",
  },
  {
    title: "Skill Gap Signals",
    description:
      "See which critical hard and soft skills are underrepresented for your target role.",
  },
  {
    title: "Section Quality Checks",
    description:
      "Catch weak summaries, vague project descriptions, and structure issues instantly.",
  },
];

export const STEPS: Step[] = [
  {
    title: "Upload Resume",
    description: "Paste your resume content or drop a text file directly in the analyzer.",
  },
  {
    title: "Pick Role Focus",
    description:
      "Choose the exact job family you are applying to so analysis stays relevant.",
  },
  {
    title: "Apply Suggestions",
    description:
      "Get concise recommendations and rewrite ideas you can use immediately.",
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    name: "Starter",
    price: "$0",
    description: "Great for one-off improvements.",
    cta: "Start free",
    features: ["3 analyses per week", "Basic ATS score", "Section-level feedback"],
  },
  {
    name: "Pro",
    price: "$19/mo",
    description: "For active job seekers running multiple versions.",
    cta: "Get Pro",
    popular: true,
    features: [
      "Unlimited analyses",
      "Role-specific optimization",
      "Rewrite suggestions",
      "Resume version tracking",
    ],
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Does this replace human resume review?",
    answer:
      "No. It accelerates your draft quality and helps you prepare better before a human review.",
  },
  {
    question: "Can I analyze different roles with the same resume?",
    answer:
      "Yes. You can run multiple role profiles and compare recommendations side by side.",
  },
  {
    question: "Is my resume stored permanently?",
    answer:
      "This frontend demo is local-only and does not send your content to any backend service.",
  },
];
