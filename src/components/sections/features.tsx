import { Section } from "@/components/layout/section";
import { Card } from "@/components/ui/card";
import { FEATURES } from "@/lib/constants";

export function Features() {
  return (
    <Section id="features" className="py-14">
      <div className="space-y-8">
        <h2 className="font-display text-3xl font-semibold text-[#082a55]">What you can do</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((item) => (
            <Card key={item.title} className="space-y-2">
              <h3 className="font-display text-xl font-semibold text-[#0d3568]">{item.title}</h3>
              <p className="text-sm leading-6 text-[#355b85]">{item.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </Section>
  );
}
