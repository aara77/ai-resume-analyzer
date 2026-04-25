import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("w-full px-5 py-16 sm:px-8 lg:px-12", className)}>
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </section>
  );
}
