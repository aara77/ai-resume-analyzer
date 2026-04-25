import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[0_8px_24px_rgba(17,36,59,0.06)]",
        className,
      )}
    >
      {children}
    </article>
  );
}
