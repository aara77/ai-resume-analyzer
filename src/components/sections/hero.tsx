import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/layout/section";

export function Hero() {
  return (
    <Section className="pt-14 sm:pt-20">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <Badge>AI Resume Analyzer</Badge>
          <h1 className="font-display text-4xl leading-tight font-semibold text-[#082a55] sm:text-5xl">
            ResumePilot
          </h1>
          <p className="max-w-xl text-base leading-7 text-[#355b85] sm:text-lg">
            Improve your resume with structured AI feedback, role-targeted insights, and
            instant clarity on what recruiters and ATS systems are missing.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button href="#analyzer-demo">Analyze Resume</Button>
            <Button href="#features" variant="ghost">
              Explore Features
            </Button>
          </div>
        </div>
        <div className="rounded-lg border border-[var(--line)] bg-white p-6 shadow-[0_10px_26px_rgba(17,36,59,0.1)]">
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0d3568]">Latest scan preview</h2>
            <div className="space-y-3 text-sm text-[#365b84]">
              <div className="flex items-center justify-between rounded-md bg-[var(--surface-muted)] px-3 py-2">
                <span>ATS match score</span>
                <strong className="text-[#0d3568]">83%</strong>
              </div>
              <div className="flex items-center justify-between rounded-md bg-[var(--surface-muted)] px-3 py-2">
                <span>Impact bullet strength</span>
                <strong className="text-[#0d3568]">Needs revision</strong>
              </div>
              <div className="flex items-center justify-between rounded-md bg-[var(--surface-muted)] px-3 py-2">
                <span>Role skill coverage</span>
                <strong className="text-[var(--success)]">Good</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
