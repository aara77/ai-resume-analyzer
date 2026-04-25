import { Section } from "@/components/layout/section";
import { Card } from "@/components/ui/card";
import { FAQ_ITEMS } from "@/lib/constants";

export function Faq() {
  return (
    <Section id="faq" className="py-14">
      <div className="space-y-8">
        <h2 className="font-display text-3xl font-semibold text-[#082a55]">FAQ</h2>
        <div className="grid gap-4">
          {FAQ_ITEMS.map((item) => (
            <Card key={item.question} className="space-y-2">
              <h3 className="font-display text-lg font-semibold text-[#0d3568]">{item.question}</h3>
              <p className="text-sm leading-6 text-[#355b85]">{item.answer}</p>
            </Card>
          ))}
        </div>
      </div>
    </Section>
  );
}
