import { Section } from "@/components/layout/section";
import { Card } from "@/components/ui/card";
import { FAQ_ITEMS } from "@/lib/constants";

export function Faq() {
  return (
    <Section id="faq" className="py-24">
      <div className="space-y-12">
        <h2 className="text-center font-display text-4xl font-bold tracking-tight text-[var(--foreground)]">Frequently Asked <span className="text-[var(--primary)]">Questions</span></h2>
        <div className="mx-auto grid max-w-3xl gap-6">
          {FAQ_ITEMS.map((item) => (
            <Card key={item.question} className="space-y-3 p-8">
              <h3 className="font-display text-xl font-bold text-[var(--foreground)]">{item.question}</h3>
              <p className="text-base leading-relaxed text-[var(--muted-ink)]">{item.answer}</p>
            </Card>
          ))}
        </div>
      </div>
    </Section>
  );
}
