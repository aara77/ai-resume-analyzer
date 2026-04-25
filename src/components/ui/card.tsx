"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      whileHover={{ 
        y: -5,
        boxShadow: "var(--shadow-premium-hover)",
        transition: { duration: 0.2, ease: "easeOut" } 
      }}
      className={cn(
        "rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-8 shadow-premium",
        className,
      )}
    >
      {children}
    </motion.article>
  );
}
