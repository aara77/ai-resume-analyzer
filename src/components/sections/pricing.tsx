import { Section } from "@/components/layout/section";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PRICING_TIERS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Pricing() {
  return (
    <Section id="pricing" className="bg-white py-14">
      <div className="space-y-8">
        <h2 className="font-display text-3xl font-semibold text-[#082a55]">Simple pricing</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {PRICING_TIERS.map((tier) => (
            <Card
              key={tier.name}
              className={cn("space-y-4", tier.popular && "border-[var(--primary)]")}
            >
              <div>
                <h3 className="font-display text-xl font-semibold text-[#0d3568]">{tier.name}</h3>
                <p className="text-sm text-[#355b85]">{tier.description}</p>
              </div>
              <p className="font-display text-3xl font-semibold text-[#082a55]">{tier.price}</p>
              <ul className="space-y-2 text-sm text-[#355b85]">
                {tier.features.map((feature) => (
                  <li key={feature}>- {feature}</li>
                ))}
              </ul>
              <Button variant={tier.popular ? "primary" : "outline"}>{tier.cta}</Button>
            </Card>
          ))}
        </div>
      </div>
    </Section>
  );
}
