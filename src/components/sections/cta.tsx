import { Section } from "@/components/layout/section";
import { Button } from "@/components/ui/button";

export function Cta() {
  return (
    <Section className="py-24">
      <div className="animate-in rounded-[32px] bg-[var(--foreground)] px-8 py-16 text-center shadow-2xl sm:px-12">
        <h2 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Get your resume <span className="text-[var(--primary)] text-emerald-400">interview-ready</span>
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-400">
          Build stronger first impressions with measurable bullet points and role-specific clarity.
        </p>
        <div className="mt-10 flex justify-center">
          <Button href="#analyzer-demo" variant="primary" className="h-14 px-10 text-lg">
            Start Free Analysis
          </Button>
        </div>
      </div>
    </Section>
  );
}
