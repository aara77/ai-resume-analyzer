import { Section } from "@/components/layout/section";
import { Button } from "@/components/ui/button";

export function Cta() {
  return (
    <Section className="py-12">
      <div className="rounded-lg border border-[var(--line)] bg-[#0f5eea] px-6 py-10 text-center sm:px-10">
        <h2 className="font-display text-3xl font-semibold text-white">Get your resume interview-ready</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-[#dce9ff] sm:text-base">
          Build stronger first impressions with measurable bullet points and role-specific clarity.
        </p>
        <div className="mt-6 flex justify-center">
          <Button href="#analyzer-demo" variant="outline" className="border-white text-white hover:bg-[#0d50c7]">
            Start Analyzing
          </Button>
        </div>
      </div>
    </Section>
  );
}
