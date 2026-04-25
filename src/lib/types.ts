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
