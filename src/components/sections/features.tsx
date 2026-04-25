"use client";

import { Section } from "@/components/layout/section";
import { Card } from "@/components/ui/card";
import { FEATURES } from "@/lib/constants";
import { motion } from "framer-motion";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export function Features() {
  return (
    <Section id="features" className="py-24">
      <div className="space-y-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl space-y-4"
        >
          <h2 className="font-display text-4xl font-bold tracking-tight text-[var(--foreground)]">
            Everything you need to <span className="text-[var(--primary)] text-emerald-600">stand out</span>
          </h2>
          <p className="text-lg text-[var(--muted-ink)]">
            Powered by advanced LLMs to provide deep, actionable insights into your professional profile.
          </p>
        </motion.div>
        <motion.div 
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {FEATURES.map((feature, i) => (
            <motion.div key={feature.title} variants={item}>
              <Card className="h-full space-y-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary)]/10 text-[var(--primary)] font-bold">
                  {i + 1}
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-xl font-bold text-[var(--foreground)]">{feature.title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--muted-ink)]">{feature.description}</p>
                </div>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </Section>
  );
}
