"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/layout/section";
import { motion } from "framer-motion";

export function Hero() {
  return (
    <Section className="pb-20 pt-16 sm:pt-24 overflow-hidden">
      <div className="grid items-center gap-16 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="space-y-8"
        >
          <Badge>AI Resume Analyzer</Badge>
          <div className="space-y-4">
            <h1 className="font-display text-5xl font-bold leading-[1.1] tracking-tight text-[var(--foreground)] sm:text-7xl">
              Elevate Your <span className="text-[var(--primary)] text-emerald-600">Career</span> With AI
            </h1>
            <p className="max-max-w-xl text-lg leading-relaxed text-[var(--muted-ink)] sm:text-xl">
              Scan your resume, spot missing impact, and improve ATS readiness in minutes with
              sophisticated AI analysis.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Button href="#analyzer-demo">Analyze Resume Now</Button>
            <Button href="#features" variant="ghost">
              Explore Platform
            </Button>
          </div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="relative"
        >
          {/* Decorative floating elements */}
          <motion.div 
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-10 -right-10 h-20 w-20 rounded-full bg-[var(--primary)]/5 blur-2xl"
          />
          <motion.div 
            animate={{ y: [0, 15, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-[var(--champagne)]/5 blur-3xl"
          />

          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 shadow-premium relative z-10">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[var(--foreground)]">Latest scan preview</h2>
                <motion.div 
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="h-2 w-12 rounded-full bg-[var(--primary)]/20" 
                />
              </div>
              <div className="space-y-4">
                {[
                  { label: "ATS match score", val: "83%", delay: 0.4 },
                  { label: "Impact bullet strength", val: "Needs revision", delay: 0.5, color: "var(--champagne)" },
                  { label: "Role skill coverage", val: "Strong", delay: 0.6, color: "var(--success)" },
                ].map((item) => (
                  <motion.div 
                    key={item.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: item.delay }}
                    className="flex items-center justify-between rounded-xl bg-[var(--surface-muted)] px-4 py-3"
                  >
                    <span className="text-sm font-medium text-[var(--muted-ink)]">{item.label}</span>
                    <strong style={{ color: item.color || "inherit" }} className="text-[var(--foreground)]">{item.val}</strong>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </Section>
  );
}
