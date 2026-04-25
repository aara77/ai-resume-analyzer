"use client";

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

type CommonProps = {
  children: ReactNode;
  className?: string;
  variant?: "primary" | "ghost" | "outline";
};

type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: never };

type LinkButtonProps = CommonProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

const base =
  "inline-flex h-11 items-center justify-center rounded-lg px-6 text-sm font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]";

const variants = {
  primary:
    "bg-[var(--primary)] text-[var(--primary-ink)] shadow-md hover:bg-[var(--accent)] hover:shadow-lg",
  ghost: "bg-transparent text-[var(--foreground)] hover:bg-[var(--surface-muted)]",
  outline:
    "border border-[var(--line)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]",
};

export function Button(props: ButtonProps | LinkButtonProps) {
  if ("href" in props && typeof props.href === "string") {
    const { className, children, variant = "primary", href, ...anchorProps } = props;
    const classes = cn(base, variants[variant], className);
    return (
      <motion.a 
        whileHover={{ scale: 1.02, y: -1 }}
        whileTap={{ scale: 0.98 }}
        className={classes} 
        href={href} 
        {...anchorProps}
      >
        {children}
      </motion.a>
    );
  }

  const { className, children, variant = "primary", ...buttonProps } = props;
  const classes = cn(base, variants[variant], className);

  return (
    <motion.button 
      whileHover={{ scale: 1.02, y: -1 }}
      whileTap={{ scale: 0.98 }}
      className={classes} 
      {...buttonProps}
    >
      {children}
    </motion.button>
  );
}
