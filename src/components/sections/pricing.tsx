import { Section } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PRICING_TIERS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Pricing() {
  return (
    <Section id="pricing" className="py-24">
      <div className="space-y-12">
        <h2 className="text-center font-display text-4xl font-bold tracking-tight text-[var(--foreground)]">Simple, transparent <span className="text-[var(--primary)]">pricing</span></h2>
        <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
          {PRICING_TIERS.map((tier) => (
            <Card
              key={tier.name}
              className={cn(
                "flex flex-col justify-between p-10", 
                tier.popular ? "border-2 border-[var(--primary)] shadow-2xl scale-105 z-10" : "bg-[var(--surface)]"
              )}
            >
              <div className="space-y-6">
                <div>
                  <h3 className="font-display text-2xl font-bold text-[var(--foreground)]">{tier.name}</h3>
                  <p className="mt-2 text-base text-[var(--muted-ink)]">{tier.description}</p>
                </div>
                <p className="font-display text-5xl font-black text-[var(--foreground)]">
                  {tier.price}<span className="text-sm font-medium text-[var(--muted-ink)]">/mo</span>
                </p>
                <ul className="space-y-4 text-sm text-[var(--muted-ink)]">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-3">
                      <div className="h-1.5 w-1.5 rounded-full bg-[var(--primary)]" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-8">
                <Button variant={tier.popular ? "primary" : "outline"} className="w-full">
                  {tier.cta}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </Section>
  );
}
