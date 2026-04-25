"use client";

import { Section } from "@/components/layout/section";
import { Card } from "@/components/ui/card";
import { STEPS } from "@/lib/constants";
import { motion } from "framer-motion";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15
    }
  }
};

const item = {
  hidden: { opacity: 0, scale: 0.95, y: 20 },
  show: { opacity: 1, scale: 1, y: 0 }
};

export function HowItWorks() {
  return (
    <Section id="how-it-works" className="bg-[var(--surface-muted)] py-24">
      <div className="space-y-12">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center font-display text-4xl font-bold tracking-tight text-[var(--foreground)]"
        >
          Simple 3-step <span className="text-[var(--primary)] text-emerald-600">process</span>
        </motion.h2>
        <motion.div 
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid gap-8 md:grid-cols-3"
        >
          {STEPS.map((step, index) => (
            <motion.div key={step.title} variants={item}>
              <Card className="border-none bg-white p-10 shadow-premium">
                <span className="mb-4 inline-block text-4xl font-black text-[var(--primary)]/10">0{index + 1}</span>
                <div className="space-y-3">
                  <h3 className="font-display text-2xl font-bold text-[var(--foreground)]">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-[var(--muted-ink)]">{step.description}</p>
                </div>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </Section>
  );
}
