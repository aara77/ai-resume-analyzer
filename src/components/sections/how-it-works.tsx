import { Section } from "@/components/layout/section";
import { Card } from "@/components/ui/card";
import { STEPS } from "@/lib/constants";

export function HowItWorks() {
  return (
    <Section id="how-it-works" className="bg-white py-14">
      <div className="space-y-8">
        <h2 className="font-display text-3xl font-semibold text-[#082a55]">How it works</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((item, index) => (
            <Card key={item.title} className="space-y-2">
              <p className="text-xs font-semibold tracking-wide text-[var(--primary)]">STEP {index + 1}</p>
              <h3 className="font-display text-xl font-semibold text-[#0d3568]">{item.title}</h3>
              <p className="text-sm leading-6 text-[#355b85]">{item.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </Section>
  );
}
